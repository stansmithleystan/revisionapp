import { T } from './theme';
import raw from '../data/ve.json';

/** [question, bonne réponse, mauvaises réponses]. */
type QA = [string, string, string[]];
export type Chapter = {
  id: string;
  /** Période, ex. « 1958-1969 ». */
  t: string;
  /** Titre du chapitre. */
  n: string;
  /** Président(s) de la période. */
  who: string;
  /** Résumé en points clés. */
  fiche: string[];
  qa: QA[];
  /** Événements datés : [année, texte]. */
  ev: [number, string][];
  /** Événements datés plus finement (chapitre récent) : [libellé, texte, clé de tri]. */
  evx?: [string, string, number][];
  /** Paires à associer : [gauche, droite]. */
  pairs: [string, string][];
};
/** Section de cours : titre, paragraphe éventuel, liste éventuelle (« terme|explication »). */
export type CoursSection = { h: string; p?: string; li?: string[] };

const data = raw as unknown as { chapters: Chapter[]; cours: Record<string, CoursSection[]> };
export const chapters = data.chapters;
export const coursOf = (ch: Chapter) => data.cours[ch.id] ?? [];

export type Card = { id: string; q: string; a: string; w: string[]; ch: Chapter };
export const cardsOf = (ch: Chapter): Card[] =>
  ch.qa.map((x, i) => ({ id: `${ch.id}-${i}`, q: x[0], a: x[1], w: x[2], ch }));
export const allCards = () => chapters.flatMap(cardsOf);

/** Événement de frise : k sert à trier, lab s'affiche. */
export type Ev = { k: number; lab: string; t: string };
export const eventsOf = (ch: Chapter): Ev[] =>
  ch.evx
    ? ch.evx.map((e) => ({ k: e[2], lab: e[0], t: e[1] }))
    : ch.ev.map((e) => ({ k: e[0], lab: String(e[0]), t: e[1] }));

// ---------- Répétition espacée ----------
/** Délai en jours avant de revoir une carte, selon sa boîte (0 à 5). */
export const INTERVALS = [0, 1, 2, 4, 7, 15];
/** Une carte est maîtrisée à partir de la boîte 3. */
export const MASTERED_BOX = 3;
/** Score au quiz qui débloque le chapitre suivant. */
export const UNLOCK_QUIZ = 70;

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** Numéro de jour d'une date « AAAA-MM-JJ ». */
export const dayNum = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};

export type CardState = { b: number; d: string };
export type VeState = {
  c: Record<string, CardState>;
  best: Record<string, number>;
  all: boolean;
  day: string;
  streak: number;
  xp: number;
};
export const emptyVe: VeState = { c: {}, best: {}, all: false, day: '', streak: 0, xp: 0 };

export const cardState = (S: VeState, id: string): CardState => S.c[id] ?? { b: 0, d: '' };
export const isDue = (S: VeState, id: string) => {
  const s = cardState(S, id);
  return !s.d || dayNum(today()) >= dayNum(s.d) + INTERVALS[s.b];
};
export const mastery = (S: VeState, ch: Chapter) => {
  const c = cardsOf(ch);
  return c.filter((x) => cardState(S, x.id).b >= MASTERED_BOX).length / c.length;
};
/** Un chapitre est ouvert si c'est le premier, si tout est débloqué, ou si le précédent est assez travaillé. */
export const isUnlocked = (S: VeState, i: number) =>
  S.all || i === 0 || (S.best[chapters[i - 1].id] ?? 0) >= UNLOCK_QUIZ || mastery(S, chapters[i - 1]) >= 0.5;
export const openChapters = (S: VeState) => chapters.filter((_, i) => isUnlocked(S, i));

export function shuffle<T>(a: T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** La bonne année et trois années proches (± 6 ans, entre 1955 et 2026), mélangées. */
export function yearOptions(y: number): number[] {
  const ys = new Set([y]);
  while (ys.size < 4) {
    const d = Math.floor(Math.random() * 13) - 6;
    if (d && y + d <= 2026 && y + d >= 1955) ys.add(y + d);
  }
  return shuffle([...ys]);
}

// ---------- Couleurs ----------
const theme = {
  head: T.headVe as string, // bandeau d'en-tête
  blue: T.rose as string, // couleur d'action de la section
  red: '#B8264F', // années, repères
  soft: T.raised as string,
  ok: T.mint as string,
  okBg: T.mintBg as string,
  koBg: T.roseBg as string,
  onHead: T.soft as string,
};
export type VeColors = typeof theme;
export function useVeColors(): VeColors {
  return theme;
}
