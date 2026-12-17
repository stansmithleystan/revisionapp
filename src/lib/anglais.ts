import * as Speech from 'expo-speech';
import type { Block } from './content';

// ---------- Types ----------
/** Une carte : [langue étudiée, français]. */
export type EnCard = [string, string];
export type EnSection = { title: string; blocks: Block[]; ex?: number };
export type Week = { n: number; phase: number; title: string; tag: string; cards: EnCard[]; sections: EnSection[] };
/**
 * Un verbe, tel que dans les fichiers : [infinitif, formes…, traduction, famille].
 * Anglais : prétérit, participe passé. Lingala : passé récent (je), futur (je).
 * Espagnol : présent (yo), indefinido (yo), participe.
 */
export type RawVerb = (string | number)[];
export type Verb = { inf: string; forms: string[]; fr: string; fam: number };
export const toVerb = (r: RawVerb): Verb => ({
  inf: String(r[0]),
  forms: r.slice(1, -2).map(String),
  fr: String(r[r.length - 2]),
  fam: Number(r[r.length - 1]),
});
/** Question d'exercice : f = cases à trous (___), s = phrase à écrire, o = lettres dans l'ordre, free = réponse libre. */
export type ExItem = { k: 'f' | 's' | 'o' | 'free'; p: string; a?: string[] };
export type Exercise = { t: string; items: ExItem[]; order?: string[]; free?: boolean };

/** Données d'un cours, telles que produites par scripts/convert.py. */
export type LangData = { weeks: Week[]; verbs: RawVerb[]; ex: Record<string, Exercise[]> };

/** Clé d'une carte dans la progression : « semaine|recto dans la langue étudiée ». */
export const cardKey = (n: number, c: EnCard) => `${n}|${c[0]}`;

// ---------- Correction ----------
export const norm = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim();

/** Retire les accents (é → e). */
export const noAcc = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Verbes : plusieurs formes acceptées (« burnt / burned »), une seule suffit.
 * Renvoie 'ok', 'accent' (juste à un accent près : compte comme une erreur) ou 'ko'.
 */
export function okVerb(inp: string, ans: string): 'ok' | 'accent' | 'ko' {
  const i = norm(inp).replace(/\s*\/\s*/g, '/');
  if (!i) return 'ko';
  const alts = ans.split(' / ').map(norm);
  const parts = i.split('/');
  if (parts.every((p) => alts.includes(p))) return 'ok';
  if (parts.every((p) => alts.map(noAcc).includes(noAcc(p)))) return 'accent';
  return 'ko';
}

/** Normalisation d'une réponse, propre à chaque langue. */
export type Nz = (x: string | undefined) => string;

/** Anglais : contractions développées, ponctuation retirée. */
export function nzEn(x: string | undefined) {
  return (' ' + (x || '') + ' ')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[—–]/g, ' ')
    .replace(/%/g, ' percent ')
    .replace(/per cent/g, 'percent')
    .replace(/won't/g, 'will not')
    .replace(/can't/g, 'cannot')
    .replace(/can not/g, 'cannot')
    .replace(/n't/g, ' not')
    .replace(/'m\b/g, ' am')
    .replace(/'re\b/g, ' are')
    .replace(/'ve\b/g, ' have')
    .replace(/'ll\b/g, ' will')
    .replace(/'d\b/g, ' would')
    .replace(/'s\b/g, ' is')
    .replace(/'/g, '')
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/-/g, ' ')
    .replace(/[.,!?;:()[\]"«»…→/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Espagnol, en gardant les accents : ¿ ¡ et ponctuation retirés. */
export function nzEsAcc(x: string | undefined) {
  return (' ' + (x || '') + ' ')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[—–]/g, ' ')
    .replace(/%/g, ' por ciento ')
    .replace(/[¿¡]/g, ' ')
    .replace(/(\d)[.\s](\d{3})/g, '$1$2')
    .replace(/-/g, ' ')
    .replace(/[.,!?;:()[\]"«»…→/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
/** Espagnol, pour corriger les exercices : un accent oublié est toléré (et signalé). */
export const nzEs: Nz = (x) => noAcc(nzEsAcc(x));

export function grade(it: ExItem, v: string[], self: boolean | undefined, nz: Nz) {
  const a = it.a ?? [];
  if (it.k === 'f') return a.every((al, bi) => al.split('|').some((x) => nz(x) === nz(v[bi])));
  if (it.k === 'o') return (v[0] || '').toLowerCase().replace(/[^a-z]/g, '') === a[0].replace(/[^a-z]/g, '');
  return !!self || a.some((x) => nz(x) === nz(v[0]));
}
/** La réponse attendue, à afficher. */
export const modelAnswer = (it: ExItem) =>
  it.k === 'f' ? (it.a ?? []).map((a) => a.split('|')[0]).join(' / ') : (it.a ?? [''])[0];

// ---------- Voix ----------
/** Voix dans une langue (« en-GB », « es-ES »). Renvoie une promesse résolue à la fin de la lecture. */
export const speakIn = (language: string) => (text: string) => {
  Speech.stop();
  return new Promise<void>((resolve) =>
    Speech.speak(text, { language, rate: 0.9, onDone: resolve, onStopped: resolve, onError: () => resolve() }),
  );
};
export const speakEn = speakIn('en-GB');
export const stopSpeech = () => {
  void Speech.stop();
};

export function shuffled<T>(a: T[]): T[] {
  return a
    .map((v) => [Math.random(), v] as const)
    .sort((x, y) => x[0] - y[0])
    .map((x) => x[1]);
}
export const randomOf = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
