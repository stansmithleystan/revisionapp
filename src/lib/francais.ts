import raw from '../data/francais.json';
import type { Block } from './content';
import { T } from './theme';

export type FrLesson = { id: number; title: string; blocks: Block[] };
/** Question à trou : t contient « ___ » à la place du mot à choisir. */
export type FrItem = { t: string; o: string[]; a: number; e: string };
export type FrSet = { id: string; lesson: number; title: string; items: FrItem[] };
/** Morceau de dictée : texte correct, ou [forme fautive, correction, explication]. */
export type DicteePart = string | [string, string, string];
export type Dictee = { id: string; title: string; parts: DicteePart[] };
/** Question prête à jouer, avec sa clé de suivi « série:index » et sa leçon. */
export type FrQuestion = FrItem & { k: string; lesson: number };

const data = raw as unknown as { lessons: FrLesson[]; sets: FrSet[]; dictees: Dictee[] };
export const lessons = data.lessons;
export const sets = data.sets;
export const dictees = data.dictees;

export const lessonById = (id: number) => lessons.find((l) => l.id === id);
export const setById = (id: string) => sets.find((s) => s.id === id);
export const dicteeById = (id: string) => dictees.find((d) => d.id === id);
/** Repère affiché dans la pastille d'une leçon. */
export const lessonMark = (id: number) => (id === 0 ? 'i' : id === 12 ? '★' : String(id));

export const setQuestions = (s: FrSet): FrQuestion[] =>
  s.items.map((it, i) => ({ ...it, k: `${s.id}:${i}`, lesson: s.lesson }));
export const allFrQuestions = () => sets.flatMap(setQuestions);
export const questionByKey = (k: string): FrQuestion | null => {
  const [sid, i] = k.split(':');
  const s = setById(sid);
  const it = s?.items[Number(i)];
  return s && it ? { ...it, k, lesson: s.lesson } : null;
};
export const faultsIn = (d: Dictee) => d.parts.filter((p) => typeof p !== 'string').length;

/** Seuil à partir duquel une série est considérée comme réussie. */
export const SET_PASS = 80;

const theme = {
  navy: T.headFr as string, // bandeau d'en-tête
  navySoft: T.soft as string,
  yellow: T.amber as string, // mot mis en valeur, fautes repérées
  heading: T.violet as string,
  red: T.rose as string,
  redBg: T.roseBg as string,
  ok: T.mint as string,
  okBg: T.mintBg as string,
  miss: T.amber as string,
  missBg: T.amberBg as string,
};
export type FrColors = typeof theme;
export function useFrColors(): FrColors {
  return theme;
}
