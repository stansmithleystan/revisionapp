/**
 * Correcteur hors ligne des textes libres, construit sur le contenu du cours.
 *
 * Il connaît tous les mots écrits dans la langue étudiée : cartes, verbes et leurs conjugaisons,
 * colonnes « lingala », « swahili »… des tableaux des leçons, passages en italique, réponses des
 * exercices. Pour chaque mot du texte, il dit s'il est connu, s'il manque un accent ou une lettre
 * spéciale, si c'est un mot français, ou s'il ressemble à un mot connu (faute de frappe probable).
 * Un mot inconnu n'est pas forcément faux : il n'est simplement pas dans le cours.
 */
import { foldPl, noAcc } from './anglais';
import type { Run, Block } from './content';
import type { Course } from './course';
import { conjugations } from './conjugation';
import { lexicon } from './assistant';

// ---------- Mots ----------

/** Minuscules, forme Unicode stable (le coréen et les accents se comparent alors bien). */
const low = (w: string) => w.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'");
/** Sans accents ni lettres spéciales du pulaar. */
const fold = (w: string) => noAcc(foldPl(low(w)));

/** Les mots d'un texte : lettres, chiffres, apostrophes et traits d'union à l'intérieur des mots. */
export function words(text: string): { w: string; at: number }[] {
  const out: { w: string; at: number }[] = [];
  const re = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ w: m[0], at: m.index });
  return out;
}

// ---------- Vocabulaire du cours ----------

const runsText = (rs: Run[]) => rs.map((r) => r.s).join('');

/** Ce qui est écrit dans la langue étudiée dans les blocs d'une leçon. */
function targetTextOf(C: Course, blocks: Block[], out: string[]) {
  const isTarget = C.speakRun ?? ((r: Run) => !!r.i);
  const names = [C.name, C.lang].map((x) => x.toLowerCase());
  const runs = (rs: Run[]) => rs.forEach((r) => isTarget(r) && out.push(r.s));
  blocks.forEach((b) => {
    switch (b.t) {
      case 'p':
      case 'h':
      case 'H':
        return runs(b.r);
      case 'q':
        return targetTextOf(C, b.blocks, out);
      case 'd':
        return targetTextOf(C, b.blocks, out);
      case 'ul':
      case 'ol':
        return b.items.forEach(runs);
      case 'table': {
        // Colonnes dont le titre est le nom de la langue (« Lingala », « Swahili standard »…).
        const cols = b.head
          .map((h, k) => (names.some((n) => runsText(h).toLowerCase().includes(n)) ? k : -1))
          .filter((k) => k >= 0);
        b.rows.forEach((row) =>
          row.forEach((cell, k) => (cols.includes(k) ? out.push(runsText(cell)) : runs(cell))),
        );
        return;
      }
    }
  });
}

export type Vocab = {
  /** Mot exact (minuscules) → nombre d'apparitions. */
  exact: Map<string, number>;
  /** Mot sans accents → formes exactes. */
  folded: Map<string, string[]>;
  /** Mots français du cours (traductions), sans accents. */
  french: Set<string>;
};

/** Ce que dit le cours dans la langue étudiée (sans la semaine `skip`, pour mesurer le correcteur). */
export function courseTexts(C: Course, skip?: number): string[] {
  const out: string[] = [];
  C.weeks.forEach((w) => {
    if (w.n === skip) return;
    w.cards.forEach(([t]) => out.push(C.id === 'ko' ? t.split(' · ')[0] : t.replace(/\s*\([^)]*\)/g, '')));
    w.sections.forEach((s) => targetTextOf(C, s.blocks, out));
    C.exercisesOf(w.n).forEach((e) =>
      e.items.forEach((it) => it.k === 'f' && (it.a ?? []).forEach((a) => out.push(a.replace(/\|/g, ' ')))),
    );
  });
  C.verbs.forEach((v) => out.push(C.id === 'ko' ? v.inf : v.inf, ...v.forms.map((f) => f.split(' / ')[0])));
  conjugations(C).forEach((x) => out.push(x.answer));
  return out;
}

const vocabs = new Map<string, Vocab>();

export function vocab(C: Course, skip?: number): Vocab {
  const id = `${C.id}|${skip ?? ''}`;
  const hit = vocabs.get(id);
  if (hit) return hit;
  const exact = new Map<string, number>();
  const french = new Set<string>();
  lexicon(C).forEach((e) => words(e.fr).forEach(({ w }) => french.add(fold(w))));
  courseTexts(C, skip).forEach((t) =>
    words(t).forEach(({ w }) => {
      const x = low(w);
      exact.set(x, (exact.get(x) ?? 0) + 1);
      // Les morceaux d'un mot composé (« kaz-la », « a-w ») comptent aussi.
      if (x.includes('-')) x.split('-').forEach((p) => p && exact.set(p, (exact.get(p) ?? 0) + 1));
    }),
  );
  const folded = new Map<string, string[]>();
  exact.forEach((_, x) => {
    const f = fold(x);
    folded.set(f, [...(folded.get(f) ?? []), x]);
  });
  const v = { exact, folded, french };
  vocabs.set(id, v);
  return v;
}

// ---------- Correction ----------

/** Accents et lettres spéciales : en espagnol et en pulaar, on les signale ; ailleurs on les tolère. */
const strictLetters = (C: Course) => C.id === 'es' || C.id === 'pl';

/** Particules coréennes collées au mot (은행에서 = 은행 + 에서). */
const KO_PARTICLES = ['에서는', '에서', '에게', '한테', '으로', '로', '은', '는', '이', '가', '을', '를', '에', '도', '의', '와', '과', '하고', '랑', '이랑', '까지', '부터', '만', '요'];

/** Distance d'édition, où deux lettres inversées comptent pour une seule faute. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let lowest = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
      lowest = Math.min(lowest, cur[j]);
    }
    if (lowest > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

export type Mark =
  | { kind: 'ok' }
  | { kind: 'accent'; fix: string }
  | { kind: 'typo'; fix: string[] }
  | { kind: 'french'; fix: string | null }
  | { kind: 'unknown' };

/** Les mots du cours les plus proches de w (fautes de frappe), du plus proche au plus fréquent. */
export function suggest(V: Vocab, w: string, n = 3): string[] {
  const f = fold(w);
  // Mots courts : trop de voisins à une lettre près, la suggestion serait souvent fausse.
  // Le coréen se compte en syllabes (un mot de 2 syllabes ≈ un mot de 5 lettres).
  if ([...low(w)].length < (/[\uac00-\ud7af]/.test(w) ? 2 : 5)) return [];
  const max = f.length >= 7 ? 2 : 1;
  const found: { x: string; d: number; c: number }[] = [];
  V.folded.forEach((forms, k) => {
    const d = distance(f, k, max);
    if (d <= max && d > 0) forms.forEach((x) => found.push({ x, d, c: V.exact.get(x) ?? 0 }));
  });
  return found
    .sort((a, b) => a.d - b.d || b.c - a.c)
    .slice(0, n)
    .map((x) => x.x);
}

/** Verdict sur un mot. `first` : premier mot de la phrase (une majuscule n'y indique pas un nom propre). */
export function check(C: Course, V: Vocab, w: string, first: boolean): Mark {
  if (/^\p{N}+$/u.test(w)) return { kind: 'ok' };
  const x = low(w);
  if (V.exact.has(x)) return { kind: 'ok' };
  if (x.includes('-') && x.split('-').every((p) => V.exact.has(p))) return { kind: 'ok' };
  if (C.id === 'ko') {
    const p = KO_PARTICLES.find((s) => x.endsWith(s) && V.exact.has(x.slice(0, -s.length)));
    if (p) return { kind: 'ok' };
  }
  // Nom propre (Stan, Paris) : majuscule au milieu d'une phrase.
  if (!first && w[0] !== x[0]) return { kind: 'ok' };
  const same = V.folded.get(fold(x));
  if (same?.length) {
    if (!strictLetters(C)) return { kind: 'ok' };
    const best = [...same].sort((a, b) => (V.exact.get(b) ?? 0) - (V.exact.get(a) ?? 0))[0];
    return { kind: 'accent', fix: best };
  }
  const fix = suggest(V, x);
  if (V.french.has(fold(x)) && fold(x).length >= 2) {
    const e = lexicon(C).find((y) => y.fr.toLowerCase().split(/[,/(]/)[0].trim() === x);
    return { kind: 'french', fix: e ? e.t : null };
  }
  if (fix.length) return { kind: 'typo', fix };
  return { kind: 'unknown' };
}

export type Report = {
  marks: { w: string; at: number; m: Mark }[];
  sentences: number;
  /** Nombre de phrases demandé par la consigne (« 6 phrases au moins »), s'il y en a un. */
  wanted: number | null;
  /** Mots des cartes de la semaine employés dans le texte. */
  weekWords: string[];
  wordCount: number;
};

/** Relit un texte libre : chaque mot, le nombre de phrases, les mots de la semaine employés. */
export function review(C: Course, text: string, week: number, instruction = ''): Report {
  const V = vocab(C);
  const ws = words(text);
  const marks = ws.map(({ w, at }) => {
    const before = text.slice(0, at).trimEnd();
    const first = !before || /[.!?…:]$/.test(before);
    return { w, at, m: check(C, V, w, first) };
  });
  const sentences = text
    .split(/[.!?…]+|\n+/)
    .filter((s) => words(s).length >= 2).length;
  const want = instruction.match(/(\d+) phrases/);
  const used = new Set(ws.map(({ w }) => fold(w)));
  // Une fois chaque mot, en minuscules (« Nazali » et « nazali » sont le même mot).
  const weekWords = [
    ...new Map(
      (C.weekByN(week)?.cards ?? [])
        .flatMap(([t]) => words(C.id === 'ko' ? t.split(' · ')[0] : t.replace(/\s*\([^)]*\)/g, '')))
        .map(({ w }) => low(w))
        .filter((w) => w.length >= 3 && used.has(fold(w)))
        .map((w) => [fold(w), w] as const),
    ).values(),
  ];
  return { marks, sentences, wanted: want ? Number(want[1]) : null, weekWords, wordCount: ws.length };
}

/** Le correcteur est-il proposé pour ce cours ? (Le japonais s'écrit sans espaces : pas de découpage fiable en mots.) */
export const canReview = (C: Course) => C.id !== 'ja';
