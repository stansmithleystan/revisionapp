/**
 * Assistant hors ligne des cours de langue : un dictionnaire et un générateur d'exercices
 * construits uniquement à partir du contenu des cours (cartes des 12 semaines et verbes).
 * Rien n'est inventé : chaque traduction et chaque réponse vient des fichiers du cours.
 */
import { foldPl, noAcc, okVerb, shuffled } from './anglais';
import type { Verb } from './anglais';
import type { Course } from './course';
import { conjugations } from './conjugation';
import type { ConjItem } from './conjugation';

// ---------- Le lexique ----------

/** Une entrée du lexique : une carte d'une semaine ou un verbe de la fiche. */
export type Entry = {
  /** Clé stable : « c|semaine|recto » ou « v|infinitif ». */
  key: string;
  /** Texte dans la langue étudiée, tel qu'écrit dans le cours. */
  t: string;
  /** Traduction française. */
  fr: string;
  /** Semaine où l'entrée est vue (0 pour les verbes de la fiche). */
  n: number;
  verb?: Verb;
  /** Textes de recherche, déjà normalisés. */
  st: string;
  sf: string;
};

/** Texte ramené à une forme simple pour chercher : minuscules, sans accents ni ponctuation. */
export const plain = (x: string) =>
  noAcc(foldPl(x.toLowerCase()))
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,!?;:()[\]"«»…→/·~¿¡。、！？「」-]/g, ' ')
    .replace(/'/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const lexicons = new Map<Course['id'], Entry[]>();

/** Toutes les entrées d'un cours (calculées une fois). */
export function lexicon(C: Course): Entry[] {
  const hit = lexicons.get(C.id);
  if (hit) return hit;
  const seen = new Set<string>();
  const out: Entry[] = [];
  C.weeks.forEach((w) =>
    w.cards.forEach(([t, fr]) => {
      const id = `${t}|${fr}`;
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ key: `c|${w.n}|${t}`, t, fr, n: w.n, st: plain(t), sf: plain(fr) });
    }),
  );
  C.verbs.forEach((v) => {
    const t = v.inf;
    out.push({
      key: `v|${v.inf}`,
      t,
      fr: v.fr,
      n: 0,
      verb: v,
      st: plain([t, ...v.forms].join(' ')),
      sf: plain(v.fr),
    });
  });
  lexicons.set(C.id, out);
  return out;
}

// ---------- Recherche ----------

/** Distance d'édition (fautes de frappe), arrêtée dès qu'elle dépasse max. */
function dist(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      low = Math.min(low, cur[j]);
    }
    if (low > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Les morceaux d'un texte qui peuvent être une réponse : « a / b », « 가요 · gayo », « やさい (yasai) ». */
const pieces = (s: string) =>
  s
    .split(/ \/ | · |[(),;]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Articles et petits mots qu'on peut omettre en cherchant (« pain » trouve « le pain », « house » trouve « a house »). */
const ARTICLES = new Set(
  'le la les l un une des du de d au aux to a an the el los las lo unos unas'.split(' '),
);
/** Formes simples d'un texte : chaque morceau, avec et sans son article. */
function formsOf(raw: string): string[] {
  const out: string[] = [];
  pieces(raw).forEach((p) => {
    const x = plain(p);
    out.push(x);
    const w = x.split(' ');
    if (w.length > 1 && ARTICLES.has(w[0])) out.push(w.slice(1).join(' '));
    if (w.length > 2 && ARTICLES.has(w[0]) && ARTICLES.has(w[1])) out.push(w.slice(2).join(' '));
  });
  return out;
}

/** Score d'une entrée pour une recherche (plus petit = meilleur), ou null si elle ne correspond pas. */
function scoreSide(text: string, raw: string, q: string): number | null {
  if (!text) return null;
  if (formsOf(raw).includes(q)) return 0;
  if (text === q) return 0;
  if (text.startsWith(q + ' ') || text.startsWith(q)) return 1;
  if ((' ' + text + ' ').includes(' ' + q + ' ')) return 2;
  if ((' ' + text).includes(' ' + q)) return 3;
  if (q.length >= 3 && text.includes(q)) return 4;
  if (q.length >= 4) {
    const max = q.length >= 8 ? 2 : 1;
    const words = text.split(' ');
    if (words.some((w) => dist(w, q, max) <= max)) return 5;
    // Plusieurs mots : la phrase entière, à quelques fautes près.
    if (q.includes(' ') && dist(text, q, max) <= max) return 5;
  }
  return null;
}

export type Hit = { e: Entry; score: number; side: 'cible' | 'fr' };

/** Cherche dans les deux sens (langue étudiée ↔ français), avec tolérance aux fautes de frappe. */
export function search(C: Course, query: string, limit = 40): Hit[] {
  const q = plain(query);
  if (!q) return [];
  const hits: Hit[] = [];
  lexicon(C).forEach((e) => {
    const a = scoreSide(e.st, e.t, q);
    const b = scoreSide(e.sf, e.fr, q);
    if (a == null && b == null) return;
    const side = b == null || (a != null && a <= b) ? 'cible' : 'fr';
    const s = Math.min(a ?? 9, b ?? 9);
    // À score égal : les textes courts (un mot) avant les phrases.
    hits.push({ e, score: s * 1000 + Math.min(e.t.length + e.fr.length, 999), side });
  });
  // Un même mot peut être à la fois une carte et un verbe de la fiche : on le garde une fois.
  const seen = new Set<string>();
  return hits
    .sort((x, y) => x.score - y.score)
    .filter((h) => {
      const id = `${plain(h.e.t)}|${plain(h.e.fr)}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, limit);
}

/** Traduction mot à mot d'une phrase : pour chaque mot, l'entrée d'un seul mot qui lui correspond exactement. */
export function wordByWord(C: Course, query: string): { w: string; e: Entry | null }[] {
  const words = query
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);
  if (words.length < 2) return [];
  const lex = lexicon(C);
  return words.map((w) => {
    const q = plain(w);
    const exact = (raw: string) => formsOf(raw).includes(q);
    const e =
      lex.find((x) => exact(x.t)) ??
      lex.find((x) => exact(x.fr)) ??
      lex.find((x) => x.verb && (x.verb.forms.some(exact) || exact(x.verb.inf))) ??
      null;
    return { w, e };
  });
}

// ---------- Mémoire des réponses ----------

/** Pour chaque entrée : niveau de 0 (à revoir) à 5 (bien su), comme des boîtes de répétition espacée. */
export type Memory = Record<string, number>;
export const MAX_BOX = 5;

/** Tirage pondéré : les entrées ratées ou jamais vues sortent bien plus souvent. */
function weighted<T extends { key: string }>(entries: T[], mem: Memory, k: number, weakOnly: boolean): T[] {
  let pool = entries.map((e) => {
    const b = mem[e.key];
    const w = b == null ? 4 : (MAX_BOX + 1 - b) ** 2;
    return { e, w, b };
  });
  if (weakOnly) pool = pool.filter((x) => x.b != null && x.b <= 1);
  const out: T[] = [];
  while (out.length < k && pool.length) {
    const tot = pool.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * tot;
    let i = 0;
    while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
    out.push(pool[i].e);
    pool.splice(i, 1);
  }
  return out;
}

// ---------- Exercices ----------

export type Kind = 'qcmFr' | 'qcmCible' | 'ecrire' | 'ordre' | 'trou' | 'paires' | 'ecoute' | 'verbe';

export const KIND_LABEL: Record<Kind, string> = {
  qcmFr: 'Choisir la traduction',
  qcmCible: 'Choisir le sens',
  ecrire: 'Écrire la traduction',
  ordre: 'Remettre dans l’ordre',
  trou: 'Phrase à trou',
  paires: 'Associer les paires',
  ecoute: 'Écoute',
  verbe: 'Conjugaison',
};

/** Une question générée. Toutes les réponses viennent du cours. */
export type Q =
  | { kind: 'qcmFr' | 'qcmCible' | 'ecoute'; e: Entry; prompt: string; options: string[]; answer: string }
  | { kind: 'ecrire'; e: Entry; prompt: string; answers: string[] }
  | { kind: 'ordre'; e: Entry; prompt: string; tiles: string[]; answer: string[] }
  | { kind: 'trou'; e: Entry; before: string; after: string; fr: string; options: string[]; answer: string }
  | { kind: 'paires'; items: Entry[] }
  | {
      kind: 'verbe';
      key: string;
      inf: string;
      fr: string;
      label: string;
      answer: string;
      /** fiche des verbes, tableau d'une leçon (autres personnes) ou modèle appris (verbes des cartes). */
      src: ConjItem['src'];
    };

/** Partie de la carte à afficher dans un QCM (on garde tout : kana et rōmaji, hangeul et romanisation). */
const show = (s: string) => s;

/** Mots d'une phrase pour « remettre dans l'ordre » et « phrase à trou ». Japonais : la lecture en rōmaji. */
function tokensOf(C: Course, t: string): string[] | null {
  if (/ \/ |→|–|…|\(std/.test(t)) return null;
  let s = t;
  if (C.id === 'ja') {
    const m = t.match(/\(([^)]+)\)/);
    if (!m) return null;
    s = m[1];
  } else if (C.id === 'ko') {
    s = t.split(' · ')[0];
  }
  s = s.replace(/\s*\([^)]*\)/g, '').trim();
  // La ponctuation isolée (« naat ! », « wapi ? ») reste collée au mot d'avant.
  const words: string[] = [];
  s.split(/\s+/)
    .filter(Boolean)
    .forEach((w) => {
      if (/^[^\p{L}\p{N}]+$/u.test(w) && words.length) words[words.length - 1] += ' ' + w;
      else words.push(w);
    });
  return words.length >= 3 && words.length <= 9 ? words : null;
}

/** Réponses acceptées quand on écrit la traduction dans la langue étudiée. */
function answersOf(C: Course, t: string): string[] | null {
  if (/ \/ |→|…/.test(t)) return null;
  const out: string[] = [];
  if (C.id === 'ko') out.push(...t.split(' · '));
  else if (C.id === 'ja') {
    out.push(t.replace(/\s*\([^)]*\)/g, ''));
    const m = t.match(/\(([^)]+)\)/);
    if (m) out.push(m[1]);
  } else {
    out.push(t.replace(/\s*\([^)]*\)/g, ''));
  }
  const ok = out.map((x) => x.trim()).filter(Boolean);
  return ok.length ? ok : null;
}

/** Une réponse écrite est-elle juste ? */
export const typedOk = (C: Course, input: string, answers: string[]) => {
  const v = C.nz(input);
  return !!v && answers.some((a) => C.nz(a) === v);
};

/** Trois mauvaises réponses plausibles : de préférence de la même semaine, et de longueur proche. */
function distractors(all: Entry[], e: Entry, side: 'fr' | 't', k = 3): string[] {
  const right = plain(e[side]);
  const cand = all.filter((x) => x !== e && !x.verb === !e.verb && plain(x[side]) !== right && plain(x.fr) !== plain(e.fr));
  const len = e[side].length;
  const near = shuffled(cand)
    .map((x) => ({ x, s: (x.n === e.n ? 0 : 1) + Math.abs(x[side].length - len) / Math.max(len, 8) + Math.random() * 0.6 }))
    .sort((a, b) => a.s - b.s);
  const out: string[] = [];
  for (const { x } of near) {
    if (out.length >= k) break;
    if (!out.some((o) => plain(o) === plain(x[side]))) out.push(x[side]);
  }
  return out;
}

export type Scope = { upTo: number; weakOnly: boolean; kinds: Kind[] };

/** Les types d'exercices possibles pour ce cours (l'écoute demande une voix sur l'appareil). */
export const kindsFor = (C: Course): Kind[] =>
  (['qcmFr', 'qcmCible', 'ecrire', 'ordre', 'trou', 'paires', 'ecoute', 'verbe'] as Kind[]).filter(
    (k) => k !== 'ecoute' || !!C.speak,
  );

/** Entrées du programme jusqu'à la semaine `upTo` (les verbes de la fiche sont toujours inclus). */
export const entriesUpTo = (C: Course, upTo: number) => lexicon(C).filter((e) => e.n <= upTo);

/**
 * Une série de `count` questions variées, tirées en priorité parmi les mots ratés ou jamais vus.
 * Renvoie une liste vide s'il n'y a rien à réviser dans la sélection.
 */
export function makeSession(C: Course, mem: Memory, scope: Scope, count = 10): Q[] {
  const all = entriesUpTo(C, scope.upTo);
  const cards = all.filter((e) => !e.verb);
  const verbs = all.filter((e) => e.verb);
  const kinds = scope.kinds.length ? scope.kinds : kindsFor(C);
  const out: Q[] = [];
  const used = new Set<string>();
  const pick = (from: Entry[], ok: (e: Entry) => boolean) => {
    const c = weighted(
      from.filter((e) => !used.has(e.key) && ok(e)),
      mem,
      1,
      scope.weakOnly,
    )[0];
    if (c) used.add(c.key);
    return c;
  };

  for (let tries = 0; out.length < count && tries < count * 6; tries++) {
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (kind === 'verbe') {
      // Une fois sur trois la fiche (forme « je »), sinon les autres personnes et les verbes des cartes.
      const extra = conjugations(C).filter((x) => x.n <= scope.upTo && !used.has(x.key));
      if (extra.length && Math.random() < 2 / 3) {
        const g = weighted(extra, mem, 1, scope.weakOnly)[0];
        if (!g) continue;
        used.add(g.key);
        out.push({ kind, key: g.key, inf: g.inf, fr: g.fr, label: g.label, answer: g.answer, src: g.src });
        continue;
      }
      const e = pick(verbs, (x) => !!x.verb && x.verb.forms.length > 0);
      if (!e?.verb) continue;
      const form = Math.floor(Math.random() * e.verb.forms.length);
      out.push({
        kind,
        key: e.key,
        inf: e.t,
        fr: e.fr,
        label: C.verbForms[form] ?? `Forme ${form + 1}`,
        answer: e.verb.forms[form],
        src: 'fiche',
      });
    } else if (kind === 'qcmFr' || kind === 'qcmCible' || kind === 'ecoute') {
      const e = pick(cards, () => true);
      if (!e) continue;
      // qcmFr : on lit le français, on choisit dans la langue étudiée ; les autres : l'inverse.
      const side = kind === 'qcmFr' ? 't' : 'fr';
      const wrong = distractors(cards, e, side);
      if (wrong.length < 2) continue;
      out.push({
        kind,
        e,
        prompt: kind === 'qcmFr' ? e.fr : show(e.t),
        options: shuffled([e[side], ...wrong]),
        answer: e[side],
      });
    } else if (kind === 'ecrire') {
      const e = pick(cards, (x) => !!answersOf(C, x.t) && !/ \/ /.test(x.fr));
      if (!e) continue;
      out.push({ kind, e, prompt: e.fr, answers: answersOf(C, e.t)! });
    } else if (kind === 'ordre') {
      const e = pick(cards, (x) => !!tokensOf(C, x.t));
      if (!e) continue;
      const answer = tokensOf(C, e.t)!;
      let tiles = shuffled(answer);
      for (let i = 0; i < 5 && tiles.join(' ') === answer.join(' '); i++) tiles = shuffled(answer);
      out.push({ kind, e, prompt: e.fr, tiles, answer });
    } else if (kind === 'trou') {
      const e = pick(cards, (x) => !!tokensOf(C, x.t));
      if (!e) continue;
      const words = tokensOf(C, e.t)!;
      // Le mot caché : le plus long (souvent le plus porteur de sens).
      const clean = (w: string) => w.replace(/[\s.,!?;:…。？！]+$/, '');
      let hole = 0;
      words.forEach((w, i) => {
        if (clean(w).length > clean(words[hole]).length) hole = i;
      });
      const answer = clean(words[hole]);
      const others = shuffled(
        cards
          .filter((x) => x !== e)
          .flatMap((x) => tokensOf(C, x.t) ?? [])
          .map(clean)
          .filter((w) => /^\p{L}/u.test(w) && w.length >= 2 && plain(w) !== plain(answer)),
      );
      const wrong: string[] = [];
      for (const w of others) {
        if (wrong.length >= 3) break;
        if (!wrong.some((o) => plain(o) === plain(w))) wrong.push(w);
      }
      if (wrong.length < 2) continue;
      // Même casse que la réponse : une majuscule ne doit pas trahir la bonne option.
      const up = answer[0] !== answer[0].toLowerCase();
      const cased = wrong.map((w) => (up ? w[0].toUpperCase() + w.slice(1) : w[0].toLowerCase() + w.slice(1)));
      out.push({
        kind,
        e,
        before: words.slice(0, hole).join(' '),
        after: words[hole].slice(answer.length) + (hole < words.length - 1 ? ' ' + words.slice(hole + 1).join(' ') : ''),
        fr: e.fr,
        options: shuffled([answer, ...cased]),
        answer,
      });
    } else if (kind === 'paires') {
      if (out.some((q) => q.kind === 'paires')) continue;
      const items: Entry[] = [];
      for (let i = 0; i < 5; i++) {
        const e = pick(cards, (x) => x.t.length <= 40 && x.fr.length <= 40 && !items.some((y) => plain(y.fr) === plain(x.fr)));
        if (e) items.push(e);
      }
      if (items.length >= 3) out.push({ kind, items });
    }
  }
  return out;
}

/** Correction d'une conjugaison, avec la normalisation du quiz de verbes du cours. */
export const verbOk = (C: Course, input: string, answer: string) => okVerb(input, answer, C.verbNz) === 'ok';
