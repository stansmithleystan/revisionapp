/**
 * Les cours de langue en 12 semaines (anglais, lingala, laari, espagnol, japonais, coréen, créole, pulaar, swahili) partagent les mêmes écrans.
 * Chaque cours est décrit ici : données, programme, textes propres à la langue, voix et couleurs.
 * Les écrans lisent le cours courant avec useCourse() ; chaque route le fournit avec <CourseContext.Provider>.
 */
import { createContext, useContext } from 'react';
import kanaData from '../data/kana.json';
import { hasJapanese, hasKorean, nzCr, nzEn, nzEs, nzEsAcc, nzJa, nzPl, nzPlVerb, nzSwVerb, sayJa, sayKo, speakEn, speakIn, toVerb } from './anglais';
import type { Exercise, LangData, Nz, Verb, Week } from './anglais';
import type { Run } from './content';
import { T } from './theme';

/* Données des cours : chargées avec require pour que TypeScript ne déduise pas le type de ces gros fichiers
   (l'inférence de type des JSON dépassait la mémoire de tsc). Ils sont produits par scripts/convert.py. */
const enData: LangData = require('../data/anglais.json');
const esData: LangData = require('../data/espagnol.json');
const jaData: LangData = require('../data/japonais.json');
const lnData: LangData = require('../data/lingala.json');
const plData: LangData = require('../data/pulaar.json');
const swData: LangData = require('../data/swahili.json');
const lrData: LangData = require('../data/laari.json');
const koData: LangData = require('../data/coreen.json');
const crData: LangData = require('../data/creole.json');

export type CourseColors = {
  /** Bandeau d'en-tête, recto des cartes. */
  deep: string;
  /** Couleur d'action de la section. */
  blue: string;
  red: string;
  ok: string;
  soft: string;
  onDeep: string;
  kicker: string;
};

export type Course = {
  id: 'en' | 'ln' | 'es' | 'ja' | 'pl' | 'sw' | 'lr' | 'ko' | 'cr';
  /** « Anglais », « Lingala », « Espagnol ». */
  name: string;
  /** « anglais », « lingala » : pour « Français → anglais ». */
  lang: string;
  /** Racine des routes. */
  base: '/anglais' | '/lingala' | '/espagnol' | '/japonais' | '/pulaar' | '/swahili' | '/laari' | '/coreen' | '/creole';
  /** Clé de sauvegarde de la progression. */
  storageKey: string;
  weeks: Week[];
  verbs: Verb[];
  exercisesOf: (n: number) => Exercise[];
  weekByN: (n: number) => Week | undefined;
  PHASES: Record<number, [string, string]>;
  TASKS: [string, string][];
  ROUTINE: [string, string][];
  FAM: Record<number, [string, string]>;
  /** Ordre conseillé des familles, et la phrase qui l'explique. */
  famOrder: number[];
  famIntro: string;
  /** Textes de l'accueil. */
  kicker: string;
  /** Mots affichés sur les faces du cube 3D de l'accueil. */
  cube: string[];
  /** Fiche des verbes. */
  verbsTitle: string;
  verbsBand: string;
  verbsIntro: string;
  /** Intitulés des formes demandées au quiz (2 ou 3 selon la langue), dans l'ordre des fichiers. */
  verbForms: string[];
  verbSearch: string;
  verbQuizNote: string;
  verbRules: [string, string];
  /** Carnet d'erreurs. */
  notesExample: string;
  lastWeekDone: string;
  /** Voix pour la langue étudiée ; null si l'appareil n'en a pas. */
  speak: ((text: string) => Promise<void>) | null;
  /** Libellé du bouton qui lit les modèles des leçons. */
  speakLabel: string;
  /** Normalisation des réponses aux exercices. */
  nz: Nz;
  /** Si présent : même normalisation, accents gardés, pour signaler un accent oublié. */
  nzAccents?: Nz;
  /** Si présent : normalisation des réponses du quiz de verbes (japonais : rōmaji ou kana). */
  verbNz?: Nz;
  /** Si présent : ce qu'il faut lire à voix haute d'un texte (japonais : les kana, sans le rōmaji). */
  say?: (text: string) => string;
  /** Si présent : passages des modèles de leçon à lire (par défaut, ceux en italique). */
  speakRun?: (r: Run) => boolean;
  /** Japonais : tableau des kana [signe, lecture en rōmaji, série] pour l'écran Kana. */
  kana?: [string, string, string][];
  /** Si présent : lettres propres à la langue, en boutons au-dessus des exercices (pulaar : ɓ ɗ ƴ ñ ŋ). */
  letters?: string[];
  colors: CourseColors;
};

const make = (d: LangData) => ({
  weeks: d.weeks,
  verbs: d.verbs.map(toVerb),
  exercisesOf: (n: number): Exercise[] => d.ex[String(n)] ?? [],
  weekByN: (n: number) => d.weeks.find((w) => w.n === n),
});

const TASKS_BASE = (listen: string): [string, string][] => [
  ['Lundi : découverte', 'Lire la leçon de grammaire et le vocabulaire de la semaine.'],
  [
    'Mardi : pratique écrite',
    'Faire tous les exercices de la leçon dans l’appli (coché automatiquement quand tous sont vérifiés).',
  ],
  ['Mercredi : écoute', listen],
  ['Jeudi : préparer la mission', 'Faire le plan de la mission orale en mots-clés.'],
  ['Vendredi : répéter', 'Dire la mission 3 fois à voix haute en chronométrant.'],
  ['Samedi : mission enregistrée', 'S’enregistrer, réécouter et noter 3 erreurs.'],
  ['Cartes mémoire', 'Avoir marqué « Je sais » sur au moins 80 % des cartes de la semaine.'],
];

export const EN: Course = {
  id: 'en',
  name: 'Anglais',
  lang: 'anglais',
  base: '/anglais',
  storageKey: 'en12',
  ...make(enData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : les temps du présent, les mots les plus fréquents, parler de soi et de son quotidien.',
    ],
    2: ['L’autonomie', 'Semaines 5 à 8 : raconter au passé, parler du futur, comparer, donner son avis, voyager.'],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : anglais professionnel, parcours, téléphone et e-mails, entretien d’embauche.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter l’épisode de la semaine avec la transcription et noter 3 expressions.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute (podcast, transcription) ou mission orale'],
  ],
  FAM: {
    1: ['Les trois formes identiques', 'A – A – A : rien ne change. Le plus facile.'],
    2: [
      'Prétérit = participe passé',
      'A – B – B : la famille la plus nombreuse. Une fois le prétérit connu, le participe est gratuit.',
    ],
    3: [
      'Le schéma i – a – u',
      'La voyelle change à chaque forme (begin, began, begun). Variante : run, come, become, overcome.',
    ],
    4: ['Participe en -n / -en', 'On les reconnaît à leur participe en -n (known, taken, written).'],
    5: ['Formes en -t ou en -ed', 'Les deux sont correctes : -t plutôt britannique, -ed plutôt américain.'],
    6: ['Totalement irréguliers', 'Aucun modèle, mais ce sont les plus fréquents : priorité absolue.'],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : le modèle d’abord, puis la liste. Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5.',
  kicker: 'De A2 à B1 · 45 minutes par jour, 6 jours sur 7',
  cube: ['Hello', 'Thanks', 'Cheers', 'Sorry', 'Please', 'Great'],
  verbsTitle: 'Verbes irréguliers',
  verbsBand: 'tableau complet, les 6 familles pour mémoriser, et un quiz.',
  verbsIntro:
    'verbes, avec leur prétérit, leur participe passé et leur traduction. Les semaines 5, 6 et 9 s’appuient sur cette fiche.',
  verbForms: ['Prétérit', 'Participe passé'],
  verbSearch: 'Chercher un verbe (anglais ou français)',
  verbQuizNote: 'Plusieurs formes acceptées (burnt / burned) : une seule suffit. Pour be, écris was/were.',
  verbRules: [
    'Pièges à retenir',
    'lie – lay – lain (être allongé) ≠ lay – laid – laid (poser) ≠ lie – lied – lied (mentir, régulier). thought vient de think, taught vient de teach. Après did ou didn’t, le verbe reste à la base : I didn’t go.',
  ],
  notesExample: '✗ I have 25 years → ✓ I’m 25',
  lastWeekDone: 'Programme terminé : fais ton bilan final !',
  speak: speakEn,
  speakLabel: '▶ Écouter le modèle en anglais',
  nz: nzEn,
  colors: {
    deep: T.headEn,
    blue: T.amber,
    red: T.rose,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const LN: Course = {
  id: 'ln',
  name: 'Lingala',
  lang: 'lingala',
  base: '/lingala',
  storageKey: 'ln12',
  ...make(lnData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : prononciation, pronoms, présent, pluriel, parler de soi, de sa famille et de son quotidien.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : raconter au passé, se déplacer, parler de ses projets, compter et négocier au marché.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : sentiments et santé, téléphone et connecteurs, lingala de Kinshasa, grande conversation en famille.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter la chanson de la semaine.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute (une soixantaine par semaine)'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis la mission orale'],
  ],
  FAM: {
    1: ['La journée', 'Les verbes de la routine : kosala → nasali → nakosala. Tous réguliers.'],
    2: ['Se déplacer', 'Aller, venir, entrer, sortir, attendre. Réguliers sauf kokende et koya (famille 6).'],
    3: ['Parler et penser', 'Dire, demander, penser, appeler, apprendre. Tous réguliers.'],
    4: ['Maison, repas, achats', 'Cuisiner, acheter, payer, ouvrir, chercher. Tous réguliers.'],
    5: [
      'Sentiments et états',
      'Attention : pour ces verbes, la forme en -i veut dire le présent : nalingi = j’aime, nabangi = j’ai peur.',
    ],
    6: ['Les plus fréquents', 'Les verbes courts et irréguliers (nakei, naye, nalei, nazwi) : priorité absolue.'],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : le modèle d’abord, puis la liste. Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5.',
  kicker: 'Du débutant à la conversation · 45 minutes par jour, 6 jours sur 7',
  cube: ['Mbote', 'Matondo', 'Bolingo', 'Esengo', 'Malamu', 'Kimia'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'passé récent et futur, 6 familles par thème, et un quiz.',
  verbsIntro:
    'verbes, avec leur passé récent, leur futur (à la 1re personne) et leur traduction. Les semaines 5, 7 et 12 s’appuient sur cette fiche.',
  verbForms: ['Passé récent (je)', 'Futur (je)'],
  verbSearch: 'Chercher un verbe (lingala ou français)',
  verbQuizNote:
    'Écris la forme avec « je » (na-). Pour koya et kolya, deux formes sont acceptées (naye / nayei, nalei / nalii) : une seule suffit.',
  verbRules: [
    'Règles à retenir',
    'Passé récent : préfixe + radical + -i (kosala → nasali). Passé : radical + -aki (nasalaki). Futur : préfixe + infinitif complet (nakosala). Pour les autres personnes, change seulement le préfixe : na-, o-, a-, to-, bo-, ba-. Les verbes de la famille 5 en -i (nalingi, nayebi, nakoki) se traduisent au présent.',
  ],
  notesExample: '✗ Nazali 25 mbula → ✓ Nazali na mbula 25',
  lastWeekDone: 'Programme terminé : malembe malembe, okokoma !',
  // Les téléphones n'ont pas de voix lingala : pas de lecture à voix haute pour ce cours.
  speak: null,
  speakLabel: '',
  nz: nzEn,
  colors: {
    deep: T.headLn,
    blue: T.sky,
    red: T.coral,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const LR: Course = {
  id: 'lr',
  name: 'Laari',
  lang: 'laari',
  base: '/laari',
  storageKey: 'lr12',
  ...make(lrData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : prononciation, pronoms, être, présent, possessifs, classes de noms : parler de soi, de sa famille, de sa maison.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : négation et questions, raconter au passé, parler de ses projets au futur, négocier au marché.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : sentiments et santé, se déplacer et téléphoner, le laari de Brazzaville, grande conversation en famille.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter la chanson ou la vidéo de la semaine et noter 3 expressions.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute en laari ou mission orale'],
  ],
  FAM: {
    1: ['La journée', 'Les verbes de la routine : kusala → ngieti sala (présent) → ngiena sala (futur).'],
    2: ['Se déplacer', 'Entrer, sortir, rentrer, attendre, tourner, arriver. Tous réguliers.'],
    3: [
      'Parler et penser',
      'Savoir, penser, demander, appeler, apprendre. Attention : kuzaba a une forme d’état, nzebi (je sais).',
    ],
    4: ['Maison, repas, achats', 'Cuisiner, acheter, vendre, payer, ouvrir, chercher. Tous réguliers.'],
    5: ['Sentiments et loisirs', 'Rire, pleurer, jouer, chanter, danser, aider.'],
    6: [
      'Les plus fréquents',
      'Les verbes courts du quotidien. kuenda et kuiza commencent par une voyelle : ngieti kwenda, ngieti kwiza. kuzola a une forme d’état : nzolele (j’aime, je veux).',
    ],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : le modèle d’abord, puis la liste. Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5.',
  kicker: 'Laari de Brazzaville · du débutant à la conversation · 45 minutes par jour, 6 jours sur 7',
  cube: ['Mbote', 'Matondo', 'Luzolo', 'Tshiese', 'Dodokolo', 'Malembe'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'présent et futur, 6 familles par thème, et un quiz.',
  verbsIntro: 'verbes, avec leur présent, leur futur (à la 1re personne) et leur traduction.',
  verbForms: ['Présent (je)', 'Futur (je)'],
  verbSearch: 'Chercher un verbe (laari ou français)',
  verbQuizNote:
    'Écris la forme avec « je » : présent = ngieti + radical, futur = ngiena + radical. Pour kuenda et kuiza, « kwenda / kwiza » et « enda / iza » sont acceptés.',
  verbRules: [
    'Règles à retenir',
    'Présent : ngieti + radical (kusala → ngieti sala). Futur : ngiena + radical (ngiena sala). Le radical, c’est l’infinitif sans ku- (kusala → sala). kuenda et kuiza gardent souvent le w : ngieti kwenda, ngieti kwiza. Quelques verbes ont une forme d’état qui se traduit au présent : nzebi (je sais), nzolele (j’aime, je veux).',
  ],
  notesExample: '✗ Ngieti sala ko → ✓ Ka ngieti sala ko',
  lastWeekDone: 'Programme terminé : matondo mingi, malembe malembe !',
  // Les téléphones n'ont pas de voix laari : pas de lecture à voix haute pour ce cours.
  speak: null,
  speakLabel: '',
  nz: nzEn,
  colors: {
    deep: T.headLr,
    blue: T.forest,
    red: T.coral,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const KO: Course = {
  id: 'ko',
  name: 'Coréen',
  lang: 'coréen',
  base: '/coreen',
  storageKey: 'ko12',
  ...make(koData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : le hangeul, se présenter, le présent poli, la famille, situer et décrire : lire, écrire et parler de soi.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : négation et questions, raconter au passé, parler de ses projets au futur, commander au restaurant et au marché.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : sentiments et santé, se déplacer et téléphoner, les niveaux de politesse, grande conversation entre amis.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter la chanson, le drama ou la vidéo de la semaine et noter 3 expressions.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute (drama, chanson) ou mission orale'],
  ],
  FAM: {
    1: [
      'La journée',
      'Les verbes de la routine, presque tous en 하다 : 공부하다 → 공부해요 (présent) → 공부했어요 (passé).',
    ],
    2: ['Se déplacer', 'Aller, venir, monter, descendre, attendre. Attention : 걷다 → 걸어요 (ㄷ devient ㄹ).'],
    3: [
      'Parler et penser',
      'Dire, écouter, savoir, apprendre. Irréguliers : 듣다 → 들어요, 묻다 → 물어요, 모르다 → 몰라요, 쓰다 → 써요.',
    ],
    4: [
      'Maison, repas, achats',
      'Manger, boire, acheter, ouvrir, donner, recevoir. Contractions : 마셔요, 줘요, 빌려요.',
    ],
    5: [
      'Sentiments et loisirs',
      'Aimer, rire, jouer, aider, et les adjectifs d’émotion. Irréguliers ㅡ (아파요) et ㅂ (더워요, 어려워요, mais 도와요).',
    ],
    6: [
      'Les plus fréquents',
      'Les verbes indispensables : 하다 → 해요, 있다 / 없다, 이다 → 이에요 / 예요, 보다 → 봐요, 되다 → 돼요.',
    ],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : le modèle d’abord, puis la liste. Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5.',
  kicker: 'Du débutant à la conversation · 45 minutes par jour, 6 jours sur 7',
  cube: ['안녕', '감사', '사랑', '친구', '한글', '화이팅'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'présent et passé polis, 6 familles par thème, et un quiz.',
  verbsIntro: 'verbes, avec leur présent poli et leur passé poli (en hangeul et en romanisation) et leur traduction.',
  verbForms: ['Présent poli', 'Passé poli'],
  verbSearch: 'Chercher un verbe (coréen, romanisation ou français)',
  verbQuizNote:
    'Écris le présent poli (-요) et le passé poli (-았어요 / -었어요), en hangeul ou en romanisation (ex. 가요 ou gayo).',
  verbRules: [
    'Règles à retenir',
    'Dictionnaire : radical + 다 (가다). Présent poli : radical + 아요 (dernière voyelle ㅏ ou ㅗ), 어요 (autres), 해요 (하다). Passé : 았어요 / 었어요 / 했어요. Contractions : 가요, 와요, 봐요, 마셔요, 배워요. Futur : -(으)ㄹ 거예요 (갈 거예요, 먹을 거예요). Négation : 안 + verbe. Irréguliers : ㅡ tombe (아파요), ㅂ → 우 (더워요), ㄷ → ㄹ (들어요), 르 → ㄹㄹ (몰라요, 불러요).',
  ],
  notesExample: '✗ 저는 학생예요 → ✓ 저는 학생이에요',
  lastWeekDone: 'Programme terminé : 수고했어요, 화이팅 !',
  speak: speakIn('ko-KR'),
  speakLabel: '▶ Écouter le modèle en coréen',
  nz: nzEn,
  say: sayKo,
  speakRun: (r) => hasKorean(r.s),
  colors: {
    deep: T.headKo,
    blue: T.cobalt,
    red: T.rose,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const CR: Course = {
  id: 'cr',
  name: 'Créole',
  lang: 'créole',
  base: '/creole',
  storageKey: 'cr12',
  ...make(crData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : prononciation, pronoms, phrases sans « être », présent avec ka, possessifs, articles : parler de soi, de sa famille, de sa maison.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : négation et questions, raconter au passé, parler de ses projets au futur, faire ses courses au marché.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : sentiments et santé, se déplacer et téléphoner, le créole de tous les jours, grande conversation en famille.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter la chanson ou la vidéo de la semaine et noter 3 expressions.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute en créole ou mission orale'],
  ],
  FAM: {
    1: [
      'La journée',
      'Les verbes de la routine. Présent : mwen ka + verbe (mwen ka lévé). Futur : mwen ké + verbe (mwen ké lévé). Le verbe ne change jamais.',
    ],
    2: ['Se déplacer', 'Aller, venir, monter, descendre, sortir, revenir… Pas de « à » après : mwen ka alé lavil.'],
    3: [
      'Les verbes d’état',
      'Savoir, connaître, vouloir, aimer, avoir… Pas de ka au présent : mwen sav, mwen vlé, mwen ni (Mart. tini). Au futur, ké comme les autres : mwen ké sav.',
    ],
    4: ['Maison, repas, achats', 'Manger, boire, cuisiner, acheter, vendre, payer, chercher. Tous sur le même modèle.'],
    5: ['Sentiments et loisirs', 'Rire, pleurer, jouer, chanter, danser, aider, lire, écouter.'],
    6: [
      'Les plus fréquents',
      'Les verbes courts du quotidien : fè, di, wè, pran, ba, palé… Attention : ba (donner) devient ban devant mwen et nou : ban mwen (donne-moi).',
    ],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : le modèle d’abord, puis la liste. Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5. La famille 3 est la plus importante : c’est elle qui n’a pas de ka au présent.',
  kicker: 'Créole de Guadeloupe et de Martinique · du débutant à la conversation · 45 minutes par jour, 6 jours sur 7',
  cube: ['Bonjou', 'Mèsi', 'Kenbé', 'Lanmou', 'Souplé', 'Dousman'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'présent et futur, 6 familles par thème, et un quiz.',
  verbsIntro: 'verbes, avec leur présent, leur futur (à la 1re personne) et leur traduction.',
  verbForms: ['Présent (je)', 'Futur (je)'],
  verbSearch: 'Chercher un verbe (créole ou français)',
  verbQuizNote:
    'Écris la forme avec « je » : présent = mwen ka + verbe (mais sans ka pour les verbes d’état, famille 3), futur = mwen ké + verbe. Les formes martiniquaises « an ka / an ké » sont acceptées, et les accents ne sont pas obligatoires.',
  verbRules: [
    'Règles à retenir',
    'Le verbe ne change jamais : ce sont les petits mots devant qui donnent le temps. Présent : ka + verbe (mwen ka manjé). Passé : verbe seul (mwen manjé = j’ai mangé). Imparfait : té ka (mwen té ka manjé). Futur : ké (mwen ké manjé). Conditionnel : té ké (mwen té ké manjé). Négatif : pa juste après le sujet (mwen pa ka manjé ; futur : mwen pa ké manjé, Mart. an pé ké manjé). Verbes d’état : pas de ka au présent (mwen sav), té au passé (mwen té sav).',
  ],
  notesExample: '✗ Mwen manjé (pour « je mange ») → ✓ Mwen ka manjé',
  lastWeekDone: 'Programme terminé : mèsi onpil, kenbé rèd !',
  // Les téléphones n'ont pas de voix créole : pas de lecture à voix haute pour ce cours.
  speak: null,
  speakLabel: '',
  nz: nzCr,
  verbNz: nzCr,
  colors: {
    deep: T.headCr,
    blue: T.hibiscus,
    red: T.coral,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const ES: Course = {
  id: 'es',
  name: 'Espagnol',
  lang: 'espagnol',
  base: '/espagnol',
  storageKey: 'es12',
  ...make(esData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : prononciation, ser et estar, le présent, parler de soi, de sa journée, de sa ville et commander au restaurant.',
    ],
    2: [
      'Raconter et se projeter',
      'Semaines 5 à 8 : les trois temps du passé (perfecto, indefinido, imparfait), le futur, le conditionnel et les pronoms.',
    ],
    3: [
      'L’autonomie',
      'Semaines 9 à 12 : impératif, subjonctif, argumenter, espagnol professionnel (téléphone, e-mails, recouvrement) et entretien d’embauche.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis faire l’écoute de la semaine (vidéo ou podcast en espagnol) et noter 3 expressions.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute en espagnol ou mission orale'],
  ],
  FAM: {
    1: [
      'Diphtongue e → ie',
      'Au présent, le e du radical devient ie quand il porte l’accent : partout sauf nosotros et vosotros (pienso, pensamos). L’indefinido reste régulier.',
    ],
    2: [
      'Diphtongue o → ue',
      'Même principe : o devient ue au présent (duermo, dormimos). Jugar fait u → ue. Volver, devolver, resolver et morir ont en plus un participe irrégulier.',
    ],
    3: [
      'Affaiblissement e → i',
      'Verbes en -ir : e devient i au présent (pido, pedimos) et aussi à la 3e personne de l’indefinido (pidió, pidieron).',
    ],
    4: [
      'Yo en -go, -zco ou -yo',
      'Seule la 1re personne du présent est irrégulière (salgo, conozco, construyo). On la retrouve dans tout le subjonctif (salga, conozca).',
    ],
    5: [
      'Indefinido « fort »',
      'Radical irrégulier à l’indefinido, terminaisons -e, -iste, -o, -imos, -isteis, -ieron, sans accent écrit (tuve, tuvo). Souvent aussi un yo irrégulier au présent.',
    ],
    6: [
      'Totalement irréguliers',
      'Aucun modèle, mais ce sont les plus fréquents : priorité absolue. Ser et ir ont le même indefinido (fui).',
    ],
    7: [
      'Participe irrégulier seulement',
      'Présent et indefinido réguliers, mais participe passé irrégulier (abierto, escrito, roto).',
    ],
    8: [
      'Orthographe au yo de l’indefinido',
      '-car → -qué, -gar → -gué, -zar → -cé pour garder le son (busqué, llegué, crucé). Leer et creer prennent un y à la 3e personne (leyó, creyó).',
    ],
  },
  famOrder: [6, 5, 1, 2, 3, 4, 7, 8],
  famIntro:
    'Apprends une famille à la fois : la règle d’abord, puis la liste (infinitif – présent yo – indefinido yo – participe). Ordre conseillé : famille 6, puis 5, 1, 2, 3, 4, 7 et 8.',
  kicker: 'De débutant à A2-B1 · 45 minutes par jour, 6 jours sur 7',
  cube: ['¡Hola!', 'Gracias', 'Vale', 'Amigo', 'Fiesta', '¡Vamos!'],
  verbsTitle: 'Verbes irréguliers',
  verbsBand: 'tableau complet, les 8 familles pour mémoriser, et un quiz.',
  verbsIntro:
    'verbes avec leur présent (yo), leur indefinido (yo), leur participe passé et leur traduction, classés en 8 familles. Les semaines 3, 5, 6, 8 et 9 s’appuient sur cette fiche.',
  verbForms: ['Présent (yo)', 'Indefinido (yo)', 'Participe'],
  verbSearch: 'Chercher un verbe (espagnol ou français)',
  verbQuizNote:
    'Écris les formes sans le pronom (pienso, pas yo pienso). Un accent oublié est signalé et compte comme une erreur : en espagnol, il change le sens (hablo ≠ habló). Pour imprimir, impreso ou imprimido sont acceptés.',
  verbRules: [
    'Pièges à retenir',
    'Ser et ir ont le même indefinido : fui, fuiste, fue… (le contexte fait la différence). Les indefinidos forts n’ont jamais d’accent écrit (tuve, hizo, dijo) alors que les réguliers en ont un (hablé, habló). Decir, traer et les verbes en -ducir font -eron et non -ieron (dijeron, trajeron, condujeron). Hacer fait hizo (avec z) à la 3e personne. Sé (je sais) prend un accent pour ne pas le confondre avec se (pronom).',
  ],
  notesExample: '✗ Soy cansado → ✓ Estoy cansado',
  lastWeekDone: 'Programme terminé : fais ton bilan final !',
  speak: speakIn('es-ES'),
  speakLabel: '▶ Écouter le modèle en espagnol',
  nz: nzEs,
  nzAccents: nzEsAcc,
  colors: {
    deep: T.headEs,
    blue: T.chili,
    red: T.rose,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const JA: Course = {
  id: 'ja',
  name: 'Japonais',
  lang: 'japonais',
  base: '/japonais',
  storageKey: 'ja12',
  ...make(jaData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : hiragana et katakana, la phrase de base, les verbes en -masu, les adjectifs, parler de soi, de sa journée et de sa famille.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : raconter au passé, la forme en -te, les projets et les invitations, compter, comparer, commander au restaurant.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : le japonais familier, expliquer et nuancer, le keigo au travail, la grande conversation finale.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter l’épisode de la semaine, noter 3 expressions et faire 10 minutes de kana.',
  ),
  ROUTINE: [
    ['10 min', 'Kana et cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute et shadowing ou mission orale'],
  ],
  FAM: {
    1: [
      'Fin en -u, -tsu, -ru → -tte',
      'Groupe 1. Au, matsu, kaeru… : la forme en -te finit en -tte (katte, matte, kaette). Attention : kaeru, hairu, shiru, hashiru sont du groupe 1.',
    ],
    2: [
      'Fin en -mu, -bu, -nu → -nde',
      'Groupe 1. Nomu, asobu, shinu… : la forme en -te finit en -nde (nonde, asonde, shinde).',
    ],
    3: ['Fin en -ku, -gu → -ite, -ide', 'Groupe 1. Kaku → kaite, oyogu → oyoide. Exception : iku → itte (famille 6).'],
    4: ['Fin en -su → -shite', 'Groupe 1. Hanasu → hanashite, kasu → kashite.'],
    5: ['Groupe 2 (-eru, -iru)', 'On enlève -ru : taberu → tabemasu → tabete. Le plus facile.'],
    6: [
      'Irréguliers',
      'Suru (faire), kuru (venir), iku (forme -te : itte) et les verbes en « nom + suru ». Priorité absolue.',
    ],
  },
  famOrder: [6, 5, 1, 2, 3, 4],
  famIntro:
    'Apprends une famille à la fois : la règle d’abord, puis la liste (dictionnaire – forme en -masu – forme en -te). Ordre conseillé : famille 6, puis 5, 1, 2, 3 et 4.',
  kicker: 'Du grand débutant au niveau JLPT N5 · 45 minutes par jour, 6 jours sur 7',
  cube: ['こんにちは', 'ありがとう', 'すし', 'さくら', 'ともだち', 'がんばって'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'forme du dictionnaire, forme en -masu, forme en -te, les 6 familles et un quiz.',
  verbsIntro:
    'verbes, avec leur forme du dictionnaire, leur forme polie en -masu, leur forme en -te et leur traduction, classés en 6 familles. Les semaines 3, 6, 7 et 9 s’appuient sur cette fiche.',
  verbForms: ['Forme en -masu', 'Forme en -te'],
  verbSearch: 'Chercher un verbe (rōmaji, kana ou français)',
  verbQuizNote:
    'Réponds en rōmaji (tabemasu) ou en kana (たべます). Les traits sur les voyelles longues sont facultatifs.',
  verbRules: [
    'Pièges à retenir',
    'Kaeru, hairu, shiru, hashiru finissent en -eru / -iru mais sont du groupe 1 (kaerimasu, kaette). Iku fait itte (et pas iite). Mimasu, okimasu, imasu, abimasu, dekimasu, karimasu sont du groupe 2 malgré le son -i. On dit shitte imasu (je sais) mais shirimasen (je ne sais pas).',
  ],
  notesExample: '✗ tanoshii deshita → ✓ tanoshikatta desu',
  lastWeekDone: 'Programme terminé : fais ton bilan final !',
  speak: speakIn('ja-JP'),
  speakLabel: '▶ Écouter le modèle en japonais',
  nz: nzJa,
  verbNz: nzJa,
  say: sayJa,
  speakRun: (r) => hasJapanese(r.s),
  kana: kanaData as [string, string, string][],
  colors: {
    deep: T.headJa,
    blue: T.indigo,
    red: T.rose,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.rose,
  },
};

export const PL: Course = {
  id: 'pl',
  name: 'Pulaar',
  lang: 'pulaar',
  base: '/pulaar',
  storageKey: 'pl12',
  ...make(plData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : prononciation, pronoms, se présenter, la famille, la journée, les classes nominales.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : raconter au passé, se déplacer, parler de ses projets, compter et négocier au marché.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : sentiments et santé, questions et téléphone, culture haalpulaar, grande conversation en famille.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter la chanson, la radio ou la vidéo de la semaine et noter 3 expressions.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute en pulaar ou mission orale'],
  ],
  FAM: {
    1: [
      'La journée',
      'Les verbes de la routine. Actifs : ñaamude → ñaamii → ñaamat. Moyens : ummaade → ummiike → ummoto.',
    ],
    2: ['Se déplacer', 'Entrer, sortir, s’arrêter, voyager, rendre visite. Aller et venir sont dans la famille 6.'],
    3: ['Parler et penser', 'Dire, demander, répondre, appeler, comprendre, oublier.'],
    4: ['Maison, repas, achats', 'Acheter, vendre, payer, ouvrir, chercher. Tous actifs et réguliers.'],
    5: [
      'Sentiments et états',
      'Attention : pour yiɗude, waawude, anndude et hulude, la forme en -i veut dire le présent : mi yiɗi = j’aime, mi huli = j’ai peur. Négatif en -aa : mi yiɗaa.',
    ],
    6: [
      'Les plus fréquents',
      'Aller, venir, faire, voir, avoir, obtenir, accepter : priorité absolue. Attention à yiyde → mi yi’ii.',
    ],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : le modèle d’abord, puis la liste. Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5.',
  kicker: 'Pulaar du Fuuta Tooro · du débutant à la conversation · 45 minutes par jour, 6 jours sur 7',
  cube: ['Jam', 'Jaraama', 'Eey', 'Munyal', 'Pulaar', 'Ɓesngu'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'accompli (passé) et inaccompli (futur), 6 familles par thème, et un quiz.',
  verbsIntro:
    'verbes, avec leur accompli (passé), leur inaccompli (habitude et futur) avec « mi » et leur traduction. Les semaines 3, 5, 7 et 12 s’appuient sur cette fiche.',
  verbForms: ['Accompli (mi …)', 'Inaccompli (mi …)'],
  verbSearch: 'Chercher un verbe (pulaar ou français)',
  verbQuizNote:
    'Écris la forme qui suit « mi » (par exemple : yahii, yahat). Tu peux aussi écrire « mi yahii ». Sans clavier pulaar, b, d, y et n sont acceptés pour ɓ, ɗ, ƴ, ñ et ŋ. Pour wiyde, deux formes sont acceptées (wiyii / wi’i) : une seule suffit.',
  verbRules: [
    'Règles à retenir',
    'Verbes actifs (-ude) : accompli en -ii (mi yahii), négatif -aani (mi yahaani) ; inaccompli en -at (mi yahat), négatif -ataa (mi yahataa). Verbes moyens (-aade) : accompli en -iike (mi ummiike), négatif -aaki ; inaccompli en -oto (mi ummoto), négatif -otaako. Avec en, min, on, ɓe, la première consonne mute : ɓe njahii, ɓe ngarii, ɓe kaalii. Les verbes d’état de la famille 5 (mi yiɗi, mi waawi, mi anndi) se traduisent au présent.',
  ],
  notesExample: '✗ Haŋki mi yahataa luumo → ✓ Haŋki mi yahaani luumo',
  lastWeekDone: 'Programme terminé : seeɗa seeɗa, a jaraama !',
  // Les téléphones n'ont pas de voix pulaar : pas de lecture à voix haute pour ce cours.
  speak: null,
  speakLabel: '',
  nz: nzPl,
  verbNz: nzPlVerb,
  letters: ['ɓ', 'ɗ', 'ƴ', 'ñ', 'ŋ'],
  colors: {
    deep: T.headPl,
    blue: T.earth,
    red: T.chili,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const SW: Course = {
  id: 'sw',
  name: 'Swahili',
  lang: 'swahili',
  base: '/swahili',
  storageKey: 'sw12',
  ...make(swData),
  PHASES: {
    1: [
      'Les fondations',
      'Semaines 1 à 4 : saluer et se présenter, ni / si / iko, les nombres, le présent et la négation, la classe des personnes et la famille.',
    ],
    2: [
      'L’autonomie',
      'Semaines 5 à 8 : les classes de noms et les adjectifs, le passé, le futur, le marché et l’argent, les possessifs, la maison et la nourriture.',
    ],
    3: [
      'La fluidité',
      'Semaines 9 à 12 : poser des questions et se déplacer, l’impératif et le subjonctif, la santé et le travail, le swahili congolais de tous les jours, le bilan.',
    ],
  },
  TASKS: TASKS_BASE(
    'Lire les dialogues et le texte de lecture à voix haute, faire les questions de lecture, puis écouter Radio Okapi en swahili, une vidéo de Goma ou de Bukavu ou une chanson.',
  ),
  ROUTINE: [
    ['10 min', 'Cartes mémoire à voix haute'],
    ['10 min', 'Leçon : grammaire, « Pour aller plus loin » et vocabulaire'],
    ['10 min', 'Dialogues et lecture à voix haute, traduction cachée'],
    ['15 min', 'Exercices dans l’appli, puis écoute (Radio Okapi, musique) ou mission orale'],
  ],
  FAM: {
    1: ['La journée', 'Tous réguliers : on retire ku-, on ajoute ni- et le temps. kusoma → ninasoma, nilisoma, nitasoma.'],
    2: ['Se déplacer', 'Venir de, arriver, attendre, voyager. Tous réguliers ; aller et venir sont dans la famille 6.'],
    3: ['Parler et penser', 'Tous réguliers. Avec kutaka, on dit très souvent nataka (je veux).'],
    4: ['Maison, repas, achats', 'Acheter, payer, apporter, chercher. Tous réguliers : ninanunua, nilinunua, nitanunua.'],
    5: [
      'Racine en voyelle',
      'La racine commence par une voyelle : ku- tombe et ne revient pas. kuandika → ninaandika, niliandika, nitaandika.',
    ],
    6: [
      'Les plus fréquents',
      'Les verbes d’une syllabe (kula, kunywa, kuja) gardent ku- : ninakula. Kwenda : ninaenda ou naenda. Être et avoir à la congolaise : niko, nina ou niko na. Priorité absolue.',
    ],
  },
  famOrder: [6, 1, 2, 3, 4, 5],
  famIntro:
    'Apprends une famille à la fois : la règle d’abord, puis la liste (infinitif – présent – passé – futur). Ordre conseillé : famille 6, puis 1, 2, 3, 4 et 5.',
  kicker: 'Swahili de l’est du Congo (Goma, Bukavu, Lubumbashi) · 45 minutes par jour',
  cube: ['Jambo', 'Asante', 'Karibu', 'Sawa sawa', 'Muzuri', 'Rafiki'],
  verbsTitle: 'Conjugaison',
  verbsBand: 'présent, passé et futur, 6 familles et un quiz.',
  verbsIntro:
    'verbes, avec leur présent, leur passé et leur futur (à la 1re personne) et leur traduction, classés en 6 familles. Les semaines 3, 6, 7 et 12 s’appuient sur cette fiche.',
  verbForms: ['Présent (je)', 'Passé (je)', 'Futur (je)'],
  verbSearch: 'Chercher un verbe (swahili ou français)',
  verbQuizNote:
    'Écris la forme avec « je » (ni-), sans mimi. Pour kwenda (ninaenda / naenda), kutaka (ninataka / nataka) et kuwa na (nina / niko na), une seule forme suffit.',
  verbRules: [
    'Règles à retenir',
    'Présent : ni + na + racine (ninasoma). Passé : ni + li + racine (nilisoma). Futur : ni + ta + racine (nitasoma). Pour les autres personnes, change seulement le sujet : ni-, u-, a-, tu-, mu-, wa-. Négatif : si + racine en -i au présent (sisomi), si + ku au passé (sikusoma), si + ta au futur (sitasoma). Les verbes d’une syllabe gardent ku- : ninakula, nilikula, nitakula.',
  ],
  notesExample: '✗ Mi hapana jua → ✓ Sijui',
  lastWeekDone: 'Programme terminé : kidogo kidogo, hongera !',
  // Pas de voix swahilie fiable sur les téléphones : pas de lecture à voix haute pour ce cours.
  speak: null,
  speakLabel: '',
  nz: nzEn,
  verbNz: nzSwVerb,
  colors: {
    deep: T.headSw,
    blue: T.olive,
    red: T.coral,
    ok: T.mint,
    soft: T.raised,
    onDeep: T.soft,
    kicker: T.amber,
  },
};

export const CourseContext = createContext<Course>(EN);
export const useCourse = () => useContext(CourseContext);
export const useEnColors = (): CourseColors => useCourse().colors;
