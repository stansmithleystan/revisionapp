import raw from '../data/content.json';
import { T } from './theme';

export type Run = { s: string; b?: number; i?: number; u?: string; sub?: number; x?: number };
export type FormulaPart = { r: Run[] } | { n: Run[]; d: Run[] };
export type Block =
  | { t: 'p' | 'h' | 'H'; r: Run[] }
  | { t: 'q'; v?: 'box' | 'warn' | 'model'; blocks: Block[] }
  | { t: 'd'; title: Run[]; blocks: Block[] }
  | { t: 'ul' | 'ol'; items: Run[][] }
  | { t: 'table'; head: Run[][]; rows: Run[][][] }
  | { t: 'f'; parts: FormulaPart[] };
export type Section = { title: string; blocks: Block[] };
export type Question = {
  q: string;
  o: string[];
  a: number;
  e: string;
  bonus?: boolean;
  id: string;
  n: number;
};
export type Theme = {
  n: number;
  title: string;
  sub: string;
  intro: Block[];
  sections: Section[];
  qcm: Question[];
};

type RawData = {
  intro: Section[];
  annex: Section[];
  themes: (Omit<Theme, 'qcm'> & { qcm: Omit<Question, 'id' | 'n'>[] })[];
};
const data = raw as unknown as RawData;

export const themes: Theme[] = data.themes.map((t) => ({
  ...t,
  qcm: t.qcm.map((q, i) => ({ ...q, id: `${t.n}-${i}`, n: t.n })),
}));
export const introSections = data.intro;
export const annexSections = data.annex;

const byN = new Map(themes.map((t) => [t.n, t]));
export const getTheme = (n: number) => byN.get(n);

/** Poids à l'examen : [nombre total de questions, dont catégorie A]. */
export const WEIGHT: Record<number, [number, number]> = {
  1: [14, 0],
  2: [6, 6],
  3: [3, 3],
  4: [2, 2],
  5: [6, 4],
  6: [25, 16],
  7: [21, 0],
  8: [25, 0],
  9: [7, 2],
  10: [3, 0],
  11: [2, 0],
  12: [6, 0],
};
export const EXAM_TOTAL = 120;

/** Couleurs des thèmes AMF : rose = tout en A, ambre = mixte, turquoise = tout en C. */
export const palette = {
  red: T.rose as string,
  blue: T.teal as string,
  amber: T.amber as string,
  green: T.mint as string,
};

export type Kind = 'A' | 'mix' | 'C';
export const kindOf = (n: number): Kind => {
  const [t, a] = WEIGHT[n];
  return a === t ? 'A' : a > 0 ? 'mix' : 'C';
};
export const colorOf = (n: number) => ({ A: palette.red, mix: palette.amber, C: palette.blue })[kindOf(n)];
/** Couleur du texte posé sur la couleur du thème. */
export const onColorOf = (_n: number) => T.onAccent as string;
export const categoryLabel = (n: number) => {
  const [t, a] = WEIGHT[n];
  return a === t ? 'Tout en A' : a > 0 ? `${a} A + ${t - a} C` : 'Tout en C';
};

/** Les questions A comptent double dans le classement des priorités. */
const priorityScore = (n: number) => WEIGHT[n][0] + WEIGHT[n][1];
export const order: number[] = themes
  .map((t) => t.n)
  .sort((a, b) => priorityScore(b) - priorityScore(a) || WEIGHT[b][1] - WEIGHT[a][1]);
export const priorityOf = (n: number) => order.indexOf(n) + 1;

export const allQuestions = (): Question[] => themes.flatMap((t) => t.qcm);

export function shuffle<T>(a: T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Tire k questions réparties selon le poids des thèmes (au moins 1 par thème). k = 0 : toute la banque. */
export function drawExam(k: number): Question[] {
  if (!k) return shuffle(allQuestions());
  const alloc = order.map((n) => {
    const x = (WEIGHT[n][0] / EXAM_TOTAL) * k;
    return { n, x, c: Math.max(1, Math.floor(x)) };
  });
  let s = alloc.reduce((acc, a) => acc + a.c, 0);
  alloc.sort((a, b) => b.x - b.c - (a.x - a.c));
  for (let j = 0; s < k; j++, s++) alloc[j % alloc.length].c++;
  const out = alloc.flatMap((a) => shuffle(getTheme(a.n)!.qcm).slice(0, a.c));
  return shuffle(out).slice(0, k);
}

// ---------- Recherche plein texte ----------
const runsText = (r: Run[]) => r.map((x) => x.s).join('');
export const blockText = (b: Block): string => {
  switch (b.t) {
    case 'p':
    case 'h':
    case 'H':
      return runsText(b.r);
    case 'q':
      return b.blocks.map(blockText).join(' ');
    case 'd':
      return runsText(b.title) + ' ' + b.blocks.map(blockText).join(' ');
    case 'ul':
    case 'ol':
      return b.items.map(runsText).join(' ');
    case 'table':
      return [...b.head, ...b.rows.flat()].map(runsText).join(' ');
    case 'f':
      return b.parts.map((p) => ('r' in p ? runsText(p.r) : runsText(p.n) + ' ' + runsText(p.d))).join(' ');
  }
};
const index = themes.flatMap((t) =>
  t.sections.map((s, i) => ({
    n: t.n,
    i,
    title: s.title,
    themeTitle: t.title,
    text: (s.title + ' ' + s.blocks.map(blockText).join(' ')).replace(/\s+/g, ' '),
  })),
);
const lower = index.map((e) => e.text.toLowerCase());

export function search(query: string) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const out: { n: number; i: number; title: string; themeTitle: string; excerpt: string }[] = [];
  index.forEach((e, k) => {
    const at = lower[k].indexOf(q);
    if (at > -1) {
      const start = Math.max(0, at - 60);
      out.push({
        n: e.n,
        i: e.i,
        title: e.title,
        themeTitle: e.themeTitle,
        excerpt: (start > 0 ? '…' : '') + e.text.slice(start, at + 100) + '…',
      });
    }
  });
  return out.slice(0, 25);
}
