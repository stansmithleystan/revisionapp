/**
 * Les sections de l'app, rangées en catégories : Finance, Culture générale, Grammaire, Langues.
 * L'accueil montre les catégories ; chaque catégorie ouvre son propre carrousel de sections.
 */
import type { CharacterKind } from '../components/characterRig';
import { themes } from './content';
import { CR, EN, ES, JA, KO, LN, LR, PL, SW } from './course';
import type { Course } from './course';
import { useLangProgress, weekDone } from './enProgress';
import { lessons } from './francais';
import { useFrProgress } from './frProgress';
import { useProgress } from './progress';
import { COUNTRY, SECTION, T } from './theme';
import { allCards, cardState, MASTERED_BOX } from './ve';
import { useVeProgress } from './veProgress';

export type CategoryId = 'finance' | 'culture' | 'grammaire' | 'langues';

/** Une carte du carrousel : une section, ou une catégorie sur l'accueil. */
export type CarouselItem = {
  href: string;
  badge: string;
  /** Couleur vive (badge, bouton, points). */
  color: string;
  /** Fond teinté de la carte. */
  deep: string;
  /** Si présent : carte pleine de `color`, et cette deuxième couleur pour la bordure et la barre (drapeaux). */
  accent?: string;
  title: string;
  desc: string;
  pct: number;
  info: string;
  /** Personnage 3D affiché sur la carte. */
  kind: CharacterKind;
};

export type Section = CarouselItem & { cat: CategoryId };

export const CATEGORIES: { id: CategoryId; title: string; badge: string; color: string; deep: string; kind: CharacterKind; desc: string }[] = [
  {
    id: 'finance',
    title: 'Finance',
    badge: '€',
    color: SECTION.amf,
    deep: T.headAmf,
    kind: 'amf',
    desc: 'La certification AMF : cours, QCM corrigés et examens blancs.',
  },
  {
    id: 'culture',
    title: 'Culture générale',
    badge: 'Cg',
    color: SECTION.ve,
    deep: T.headVe,
    kind: 've',
    desc: 'La vie politique sous la Ve République : cours, cartes mémoire, quiz et jeux.',
  },
  {
    id: 'grammaire',
    title: 'Grammaire',
    badge: 'Aa',
    color: SECTION.fr,
    deep: T.headFr,
    kind: 'fr',
    desc: 'Le français : orthographe et grammaire, exercices et dictées.',
  },
  {
    id: 'langues',
    title: 'Langues',
    badge: 'Lg',
    color: SECTION.en,
    deep: T.headEn,
    kind: 'en',
    desc: 'Anglais, coréen, créole, espagnol, japonais, laari, lingala, pulaar et swahili, chacun en 12 semaines.',
  },
];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);

/** Toutes les sections, avec leur progression, dans l'ordre d'affichage. */
export function useSections(): Section[] {
  const amf = useProgress().state;
  const fr = useFrProgress().state;
  const ve = useVeProgress().state;
  const lang = {
    en: useLangProgress('en').state,
    es: useLangProgress('es').state,
    ln: useLangProgress('ln').state,
    sw: useLangProgress('sw').state,
    lr: useLangProgress('lr').state,
    ko: useLangProgress('ko').state,
    cr: useLangProgress('cr').state,
    pl: useLangProgress('pl').state,
    ja: useLangProgress('ja').state,
  };

  const secAll = themes.reduce((a, t) => a + t.sections.length, 0);
  const secRead = themes.reduce((a, t) => a + t.sections.filter((_, i) => amf.read[`${t.n}:${i}`]).length, 0);
  const frRead = lessons.filter((l) => fr.read[l.id]).length;
  const cards = allCards();
  const veDone = cards.filter((x) => cardState(ve, x.id).b >= MASTERED_BOX).length;

  // Un cours de langue : carte aux couleurs du drapeau du pays.
  const course = (C: Course, badge: string, title: string, desc: string): Section => {
    const done = C.weeks.filter((w) => weekDone(lang[C.id], w.n)).length;
    const flag = COUNTRY[C.id];
    return {
      cat: 'langues',
      href: C.base,
      badge,
      color: flag.main,
      deep: flag.tint,
      accent: flag.accent,
      title,
      desc,
      pct: done / C.weeks.length,
      info: `${done}/${C.weeks.length} semaines terminées`,
      kind: C.id,
    };
  };

  return [
    {
      cat: 'finance',
      href: '/amf',
      deep: T.headAmf,
      badge: 'AMF',
      color: SECTION.amf,
      title: 'Certification AMF',
      desc: '12 thèmes, QCM corrigés et examens blancs.',
      pct: secRead / secAll,
      info: `${secRead}/${secAll} parties lues`,
      kind: 'amf',
    },
    {
      cat: 'culture',
      href: '/politique',
      deep: T.headVe,
      badge: 'Ve',
      color: SECTION.ve,
      title: 'Vie politique : la Ve République',
      desc: 'De 1958 à nos jours : cours, cartes mémoire, quiz et jeux.',
      pct: veDone / cards.length,
      info: `${veDone}/${cards.length} cartes maîtrisées`,
      kind: 've',
    },
    {
      cat: 'grammaire',
      href: '/francais',
      deep: COUNTRY.fr.tint,
      accent: COUNTRY.fr.accent,
      badge: 'Fr',
      color: COUNTRY.fr.main,
      title: 'Français',
      desc: 'Orthographe et grammaire : leçons, exercices et dictées.',
      pct: frRead / lessons.length,
      info: `${frRead}/${lessons.length} leçons lues`,
      kind: 'fr',
    },
    course(EN , 'En', 'Anglais en 12 semaines', 'De A2 à B1 : leçons, exercices corrigés, cartes mémoire et verbes irréguliers.'),
    course(
      KO,
      '한',
      'Coréen en 12 semaines',
      'Du hangeul à la conversation : leçons, exercices corrigés, cartes mémoire à écouter et conjugaison.',
    ),
    course(
      CR,
      'Cr',
      'Créole en 12 semaines',
      'Le créole de Guadeloupe et de Martinique, du débutant à la conversation : leçons, exercices corrigés, cartes mémoire et conjugaison.',
    ),
    course(
      ES ,
      'Es',
      'Espagnol en 12 semaines',
      'De débutant à A2-B1 : leçons, exercices corrigés, cartes mémoire et 89 verbes irréguliers.',
    ),
    course(
      JA ,
      '日本',
      'Japonais en 12 semaines',
      'Du grand débutant au JLPT N5 : kana, leçons, exercices corrigés, cartes mémoire et conjugaison.',
    ),
    course(
      LR,
      'Lr',
      'Laari en 12 semaines',
      'Le laari (kikongo) de Brazzaville, du débutant à la conversation : leçons, exercices corrigés, cartes mémoire et conjugaison.',
    ),
    course(
      LN ,
      'Ln',
      'Lingala en 12 semaines',
      'Du débutant à la conversation : leçons, exercices corrigés, cartes mémoire et conjugaison.',
    ),
    course(
      PL ,
      'Pl',
      'Pulaar en 12 semaines',
      'Pulaar du Fuuta Tooro, du débutant à la conversation : leçons, exercices corrigés, cartes mémoire et conjugaison.',
    ),
    course(
      SW ,
      'Sw',
      'Swahili en 12 semaines',
      'Le swahili de l’est du Congo : leçons, exercices corrigés, cartes mémoire et conjugaison.',
    ),
  ];
}

/** La catégorie d'une page de section, d'après le début de son adresse (« /anglais/semaine/3 » → langues). */
export function categoryOfPath(path: string): CategoryId | undefined {
  const base = '/' + (path.split('/').filter(Boolean)[0] ?? '');
  if (base === '/amf' || ['/parcours', '/theme', '/qcm', '/examen', '/erreurs', '/fiche'].includes(base)) return 'finance';
  if (base === '/politique' || base === '/ve') return 'culture';
  if (base === '/francais') return 'grammaire';
  if (['/anglais', '/espagnol', '/creole', '/lingala', '/laari', '/swahili', '/pulaar', '/japonais', '/coreen'].includes(base)) return 'langues';
  return undefined;
}
