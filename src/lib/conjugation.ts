/**
 * Moteur de conjugaison hors ligne, à deux étages :
 *
 * 1. Les personnes (tu, il, nous, vous, ils), d'après les tableaux des leçons : la forme « je » de la
 *    fiche des verbes est changée selon le préfixe ou l'auxiliaire enseigné dans le cours.
 *    Lingala (semaine 1), swahili (semaine 3), laari (semaines 2 et 7), créole (semaine 2).
 *
 * 2. Un petit modèle appris sur la fiche des verbes : pour chaque verbe connu, il retient comment on
 *    passe de l'infinitif à chaque forme (préfixe et terminaison changés autour du radical), puis
 *    conjugue un infinitif nouveau par vote des verbes qui lui ressemblent le plus (même fin de mot).
 *    Sa précision est mesurée en cachant chaque verbe tour à tour ; il ne s'active que pour les formes
 *    où il dépasse PRECISION_MIN, et seulement quand ses voisins sont presque unanimes.
 */
import type { Verb } from './anglais';
import type { Course } from './course';

// ---------- 1. Les personnes, d'après les leçons ----------

/** Pronoms français, dans l'ordre des tableaux des leçons (sans « je », déjà dans la fiche). */
export const PERSONS = ['tu', 'il / elle', 'nous', 'vous', 'ils / elles'] as const;

/** Pour chaque cours : comment passer de la forme « je » aux autres personnes. */
type PersonRule = { re: RegExp; to: [string, string, string, string, string] };
const PERSON_RULES: Partial<Record<Course['id'], { rules: PersonRule[]; src: string }>> = {
  // Préfixes sujets na-, o-, a-, to-, bo-, ba- (tableau « Pronom / Préfixe sujet », semaine 1).
  ln: { rules: [{ re: /^na/, to: ['o', 'a', 'to', 'bo', 'ba'] }], src: 'leçon de la semaine 1' },
  // ni-, u-, a-, tu-, mu-, wa- (tableau « Sujet / Préfixe », semaine 3 : munasoma, wanasoma).
  sw: { rules: [{ re: /^ni/, to: ['u', 'a', 'tu', 'mu', 'wa'] }], src: 'leçon de la semaine 3' },
  // Présent ngieti / weti / keti / tweti / lweti / beti (semaine 2) ; futur ngiena / wena / kena… (semaine 7).
  lr: {
    rules: [
      { re: /^ngieti(?= )/, to: ['weti', 'keti', 'tweti', 'lweti', 'beti'] },
      { re: /^ngiena(?= )/, to: ['wena', 'kena', 'tuena', 'luena', 'bena'] },
    ],
    src: 'leçons des semaines 2 et 7',
  },
  // mwen ka / ou ka / i ka / nou ka / zòt ka / yo ka (semaine 2). « an » (Martinique) n'existe qu'à « je ».
  cr: { rules: [{ re: /^mwen(?= )/, to: ['ou', 'i', 'nou', 'zòt', 'yo'] }], src: 'leçon de la semaine 2' },
};

/** Le cours sait-il conjuguer aux autres personnes ? */
export const hasPersons = (C: Course) => !!PERSON_RULES[C.id];
export const personSource = (C: Course) => PERSON_RULES[C.id]?.src ?? '';

/** Une forme « je » (« nasali », « mwen ka fè / an ka fè ») à la personne p (0 = tu … 4 = ils), ou null. */
export function toPerson(C: Course, je: string, p: number): string | null {
  const def = PERSON_RULES[C.id];
  if (!def) return null;
  const alts = je
    .split(' / ')
    .map((a) => {
      const r = def.rules.find((x) => x.re.test(a));
      return r ? a.replace(r.re, r.to[p]) : null;
    })
    .filter((a): a is string => !!a);
  return alts.length ? [...new Set(alts)].join(' / ') : null;
}

/** « Futur (je) » → « Futur (nous) ». */
export const labelFor = (label: string, p: number) =>
  /\(je\)/.test(label) ? label.replace('(je)', `(${PERSONS[p]})`) : `${label} (${PERSONS[p]})`;

// ---------- 2. Le modèle appris ----------

/** Seuil de précision (validation en cachant chaque verbe) pour activer une forme. */
export const PRECISION_MIN = 0.95;
/** Part minimale des votes pour la réponse retenue, et nombre minimal de verbes qui la soutiennent. */
const SHARE_MIN = 0.8;
const SUPPORT_MIN = 3;

/** Texte sur lequel le modèle travaille : rōmaji en japonais, jamos en coréen (pour voir les voyelles). */
function infKey(C: Course, inf: string) {
  if (C.id === 'ja') return (inf.split(' · ')[1] ?? inf).trim();
  if (C.id === 'ko') return inf.split(' · ')[0].trim().normalize('NFD');
  return inf;
}
function formKey(C: Course, form: string) {
  const first = form.split(' / ')[0].trim();
  return C.id === 'ko' ? first.normalize('NFD') : first;
}
const out = (C: Course, s: string) => (C.id === 'ko' ? s.normalize('NFC') : s);

/** Règle : on retire aPre et aSuf autour du radical de l'infinitif, puis on ajoute bPre et bSuf. */
type Rule = { aPre: string; aSuf: string; bPre: string; bSuf: string };

/** Le plus long morceau commun aux deux mots : c'est le radical. */
function stem(a: string, b: string): [number, number, number] {
  let best: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++) {
      let k = 0;
      while (i + k < a.length && j + k < b.length && a[i + k] === b[j + k]) k++;
      if (k > best[2]) best = [i, j, k];
    }
  return best;
}
function ruleOf(a: string, b: string): Rule | null {
  const [i, j, k] = stem(a, b);
  if (k < 2) return null;
  return { aPre: a.slice(0, i), aSuf: a.slice(i + k), bPre: b.slice(0, j), bSuf: b.slice(j + k) };
}
function apply(r: Rule, x: string): string | null {
  if (!x.startsWith(r.aPre) || !x.endsWith(r.aSuf) || x.length - r.aPre.length - r.aSuf.length < 2) return null;
  return r.bPre + x.slice(r.aPre.length, x.length - r.aSuf.length) + r.bSuf;
}
const commonEnd = (a: string, b: string) => {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
  return n;
};

type Sample = { inf: string; rule: Rule; right: string[] };
type Guess = { form: string; share: number; support: number };

/** Vote des verbes connus : ceux qui finissent comme x comptent beaucoup plus (×4 par lettre commune). */
function guess(samples: Sample[], x: string): Guess | null {
  const votes = new Map<string, { w: number; n: number }>();
  let tot = 0;
  samples.forEach((s) => {
    const f = apply(s.rule, x);
    if (f == null) return;
    const w = 4 ** commonEnd(s.inf, x);
    tot += w;
    const v = votes.get(f) ?? { w: 0, n: 0 };
    v.w += w;
    v.n++;
    votes.set(f, v);
  });
  let best: Guess | null = null;
  votes.forEach((v, form) => {
    if (!best || v.w / tot > best.share) best = { form, share: v.w / tot, support: v.n };
  });
  return best;
}
const confident = (g: Guess | null): g is Guess => !!g && g.share >= SHARE_MIN && g.support >= SUPPORT_MIN;

/** Ce que le modèle a appris pour une forme, et sa précision mesurée. */
export type FormModel = {
  form: number;
  label: string;
  /** Verbes cachés pour lesquels le modèle était sûr de lui, et combien il en a réussis. */
  tested: number;
  right: number;
  /** Verbes de la fiche pour lesquels il n'a pas osé répondre (voisins pas d'accord). */
  abstained: number;
  active: boolean;
  samples: Sample[];
};

const models = new Map<Course['id'], FormModel[]>();

/** Apprend chaque forme du cours et mesure sa précision en cachant chaque verbe tour à tour. */
export function learn(C: Course): FormModel[] {
  const hit = models.get(C.id);
  if (hit) return hit;
  const res = C.verbForms.map((label, f) => {
    const samples: Sample[] = [];
    C.verbs.forEach((v) => {
      const form = v.forms[f];
      if (!form) return;
      const a = infKey(C, v.inf);
      const rule = ruleOf(a, formKey(C, form));
      const right = form.split(' / ').map((x) => (C.id === 'ko' ? x.normalize('NFD') : x).trim());
      if (rule) samples.push({ inf: a, rule, right });
    });
    let tested = 0;
    let right = 0;
    let abstained = 0;
    samples.forEach((s, i) => {
      const g = guess(
        samples.filter((_, j) => j !== i),
        s.inf,
      );
      if (!confident(g)) {
        abstained++;
        return;
      }
      tested++;
      if (s.right.includes(g.form)) right++;
    });
    const active = tested >= 8 && right / tested >= PRECISION_MIN;
    return { form: f, label, tested, right, abstained, active, samples };
  });
  models.set(C.id, res);
  return res;
}

/** Conjugue un infinitif nouveau à la forme f, si le modèle est actif et sûr de lui. */
export function predict(C: Course, inf: string, f: number): string | null {
  const m = learn(C)[f];
  if (!m?.active) return null;
  const g = guess(m.samples, infKey(C, inf));
  return confident(g) ? out(C, g.form) : null;
}

// ---------- Les verbes à conjuguer ----------

/** Une question de conjugaison toute prête. */
export type ConjItem = {
  key: string;
  inf: string;
  fr: string;
  label: string;
  answer: string;
  /** Semaine où le verbe est vu (0 : fiche des verbes, toujours disponible). */
  n: number;
  /** D'où vient la réponse : la fiche, un tableau de leçon, ou le modèle appris. */
  src: 'fiche' | 'leçon' | 'modèle';
};

/** L'infinitif d'une carte ressemble-t-il à ceux de la fiche (même début ou même fin) ? */
function looksLikeVerb(C: Course, t: string, fr: string, verbs: Verb[]) {
  if (/[ /(?!.,…]/.test(t.split(' · ')[0].replace(/ \([^)]*\)/, '')) && C.id !== 'ja') return false;
  // Le français doit être un infinitif : « manger », « se lever », « s'habiller ».
  const f = fr.trim().toLowerCase();
  if (!/^(se |s'|s’)?[a-zàâçéèêëîïôûùüÿœ-]+(er|ir|re|oir)\b/.test(f)) return false;
  if (C.id === 'ja') return / · [a-z]+u$/.test(t);
  const k = infKey(C, t);
  const keys = verbs.map((v) => infKey(C, v.inf));
  const end = (n: number) => keys.filter((x) => x.length > n && x.slice(-n) === k.slice(-n)).length;
  const start = (n: number) => keys.filter((x) => x.length > n && x.slice(0, n) === k.slice(0, n)).length;
  return end(2) >= keys.length * 0.3 || start(2) >= keys.length * 0.6;
}

const conjCache = new Map<Course['id'], ConjItem[]>();

/**
 * Toutes les questions de conjugaison qu'on peut poser :
 * la fiche (forme « je »), la fiche aux autres personnes, et les verbes des cartes conjugués par le modèle.
 */
export function conjugations(C: Course): ConjItem[] {
  const hit = conjCache.get(C.id);
  if (hit) return hit;
  const items: ConjItem[] = [];
  const add = (inf: string, fr: string, label: string, answer: string, src: ConjItem['src'], n = 0) =>
    items.push({ key: `g|${inf}|${label}`, inf, fr, label, answer, src, n });

  C.verbs.forEach((v) =>
    v.forms.forEach((form, f) => {
      const label = C.verbForms[f] ?? `Forme ${f + 1}`;
      PERSONS.forEach((_, p) => {
        const x = toPerson(C, form, p);
        if (x) add(v.inf, v.fr, labelFor(label, p), x, 'leçon');
      });
    }),
  );

  const known = new Set(C.verbs.map((v) => infKey(C, v.inf)));
  const seen = new Set<string>();
  C.weeks.forEach((w) =>
    w.cards.forEach(([t, fr]) => {
      const inf = t.trim();
      const k = infKey(C, inf);
      if (known.has(k) || seen.has(k) || !looksLikeVerb(C, inf, fr, C.verbs)) return;
      seen.add(k);
      C.verbForms.forEach((label, f) => {
        const x = predict(C, inf, f);
        if (!x) return;
        add(inf, fr, label, x, 'modèle', w.n);
        PERSONS.forEach((_, p) => {
          const y = toPerson(C, x, p);
          if (y) add(inf, fr, labelFor(label, p), y, 'modèle', w.n);
        });
      });
    }),
  );
  conjCache.set(C.id, items);
  return items;
}

/** Tableau complet d'un verbe de la fiche : chaque forme à chaque personne enseignée. */
export function paradigm(C: Course, v: Verb): { label: string; rows: [string, string][] }[] {
  return v.forms.map((form, f) => ({
    label: (C.verbForms[f] ?? '').replace(/ ?\((je|yo|mi …)\)/, ''),
    rows: [
      ['je', form] as [string, string],
      ...PERSONS.map((p, i) => [p, toPerson(C, form, i)] as [string, string | null]).filter(
        (r): r is [string, string] => !!r[1],
      ),
    ],
  }));
}
