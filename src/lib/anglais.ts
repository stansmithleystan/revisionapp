import * as Speech from 'expo-speech';
import type { Block } from './content';
import { setSpeaking } from './music';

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
export function okVerb(inp: string, ans: string, nz?: Nz): 'ok' | 'accent' | 'ko' {
  // Langue avec sa propre normalisation (japonais : rōmaji ou kana) : une des formes données suffit.
  if (nz) {
    const v = nz(inp);
    return v && ans.split(' / ').some((a) => nz(a) === v) ? 'ok' : 'ko';
  }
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

// ---------- Pulaar ----------
/** Lettres propres au pulaar, ramenées à la lettre simple : on peut répondre sans clavier pulaar (ɓ → b, ñ → n…). */
export const foldPl = (x: string) =>
  x
    .toLowerCase()
    .replace(/ɓ/g, 'b')
    .replace(/ɗ/g, 'd')
    .replace(/ƴ/g, 'y')
    .replace(/[ŋñ]/g, 'n');
/** Pulaar, pour corriger les exercices : lettres spéciales facultatives, ponctuation retirée. */
export const nzPl: Nz = (x) => nzEn(foldPl(x || ''));
/** Pulaar, quiz de verbes : on peut écrire « yahii » ou « mi yahii ». */
export const nzPlVerb: Nz = (x) =>
  foldPl(x || '')
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^mi /, '');

// ---------- Swahili ----------
/** Swahili, quiz de verbes : on peut écrire « ninasoma » ou « mimi ninasoma ». */
export const nzSwVerb: Nz = (x) =>
  (x || '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(mimi|mi) /, '');

// ---------- Coréen ----------
/** Un passage contient-il du hangeul ? */
export const hasKorean = (x: string) => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(x);
/** Ce qu'il faut lire d'un texte coréen : les morceaux en hangeul, sans la romanisation (« 가요 / gayo » → « 가요 »). */
export const sayKo = (x: string) =>
  x
    .replace(/\s*\([^)]*\)/g, '')
    .split(/ · | \/ /)
    .filter(hasKorean)
    .join(', ') || x;

// ---------- Créole ----------
/** Créole, exercices et quiz de verbes : accents, ponctuation et espaces facultatifs. */
export const nzCr: Nz = (x) =>
  noAcc(x || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

// ---------- Japonais ----------
/** Lecture en rōmaji de chaque hiragana (les katakana sont d'abord ramenés aux hiragana). */
const KR: Record<string, string> = {
  あ: 'a',
  い: 'i',
  う: 'u',
  え: 'e',
  お: 'o',
  か: 'ka',
  き: 'ki',
  く: 'ku',
  け: 'ke',
  こ: 'ko',
  が: 'ga',
  ぎ: 'gi',
  ぐ: 'gu',
  げ: 'ge',
  ご: 'go',
  さ: 'sa',
  し: 'shi',
  す: 'su',
  せ: 'se',
  そ: 'so',
  ざ: 'za',
  じ: 'ji',
  ず: 'zu',
  ぜ: 'ze',
  ぞ: 'zo',
  た: 'ta',
  ち: 'chi',
  つ: 'tsu',
  て: 'te',
  と: 'to',
  だ: 'da',
  ぢ: 'ji',
  づ: 'zu',
  で: 'de',
  ど: 'do',
  な: 'na',
  に: 'ni',
  ぬ: 'nu',
  ね: 'ne',
  の: 'no',
  は: 'ha',
  ひ: 'hi',
  ふ: 'fu',
  へ: 'he',
  ほ: 'ho',
  ば: 'ba',
  び: 'bi',
  ぶ: 'bu',
  べ: 'be',
  ぼ: 'bo',
  ぱ: 'pa',
  ぴ: 'pi',
  ぷ: 'pu',
  ぺ: 'pe',
  ぽ: 'po',
  ま: 'ma',
  み: 'mi',
  む: 'mu',
  め: 'me',
  も: 'mo',
  や: 'ya',
  ゆ: 'yu',
  よ: 'yo',
  ら: 'ra',
  り: 'ri',
  る: 'ru',
  れ: 're',
  ろ: 'ro',
  わ: 'wa',
  を: 'o',
  ん: 'n',
  ぁ: 'a',
  ぃ: 'i',
  ぅ: 'u',
  ぇ: 'e',
  ぉ: 'o',
  ゔ: 'vu',
};
/** Kana → rōmaji (petit tsu, sons combinés en ya/yu/yo, petites voyelles). */
export function kanaToRomaji(text: string): string {
  const s = text.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  let o = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === 'っ') {
      const r = KR[s[i + 1]] ?? '';
      o += r.startsWith('ch') ? 't' : (r[0] ?? '');
      continue;
    }
    if (c === 'ー') continue;
    if ('ゃゅょ'.includes(c)) {
      const y = ({ ゃ: 'a', ゅ: 'u', ょ: 'o' } as Record<string, string>)[c];
      if (/(sh|ch|j)i$/.test(o)) o = o.slice(0, -1) + y;
      else if (o.endsWith('i')) o = o.slice(0, -1) + 'y' + y;
      else o += 'y' + y;
      continue;
    }
    if ('ぁぃぅぇぉ'.includes(c) && o.length) {
      o = o.replace(/[aiueo]$/, '') + KR[c];
      continue;
    }
    o += KR[c] ?? c;
  }
  return o;
}
/**
 * Japonais : une réponse en kana ou en rōmaji (Hepburn ou Kunrei, avec ou sans traits sur les
 * voyelles longues) est ramenée à une même forme, pour comparer « たべます », « tabemasu »…
 */
export const nzJa: Nz = (x) => {
  let s = kanaToRomaji(String(x || '').normalize('NFKC'))
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  s = s
    .replace(/[’‘`´']/g, '')
    .replace(/[—–-]/g, '')
    .replace(/[.,!?;:()[\]"«»…→/。、！？「」・〜~ ]/g, '');
  s = s
    .replace(/wo/g, 'o')
    .replace(/tch/g, 'tty')
    .replace(/sh/g, 'sy')
    .replace(/ch/g, 'ty')
    .replace(/ts/g, 't')
    .replace(/j/g, 'zy')
    .replace(/f/g, 'h')
    .replace(/(sy|ty|zy)i/g, (_m, a: string) => a[0] + 'i')
    .replace(/m(?=[bmp])/g, 'n');
  s = s.replace(/ha/g, 'wa').replace(/he/g, 'e');
  return s
    .replace(/([aiueo])\1+/g, '$1')
    .replace(/ou/g, 'o')
    .replace(/ei/g, 'e')
    .replace(/nn/g, 'n');
};
/** Japonais à lire à voix haute : la partie en kana ou kanji, sans le rōmaji ni la traduction. */
export const sayJa = (x: string) =>
  (x.includes(' / ') ? x.split(' / ')[1] : x.split(' · ')[0]).replace(/\s*\([^)]*\)/g, '').trim();
/** Un passage contient-il du japonais (kana ou kanji) ? */
export const hasJapanese = (x: string) => /[\u3040-\u30ff\u4e00-\u9faf]/.test(x);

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
  // La bande son se tait pendant la lecture.
  setSpeaking(true);
  return new Promise<void>((resolve) => {
    const end = () => {
      setSpeaking(false);
      resolve();
    };
    Speech.speak(text, { language, rate: 0.9, onDone: end, onStopped: end, onError: end });
  });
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
