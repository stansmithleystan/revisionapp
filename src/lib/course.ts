/**
 * Les cours de langue en 12 semaines (anglais, lingala, espagnol) partagent les mêmes écrans.
 * Chaque cours est décrit ici : données, programme, textes propres à la langue, voix et couleurs.
 * Les écrans lisent le cours courant avec useCourse() ; chaque route le fournit avec <CourseContext.Provider>.
 */
import { createContext, useContext } from 'react';
import enData from '../data/anglais.json';
import esData from '../data/espagnol.json';
import lnData from '../data/lingala.json';
import { nzEn, nzEs, nzEsAcc, speakEn, speakIn, toVerb } from './anglais';
import type { Exercise, LangData, Nz, Verb, Week } from './anglais';
import { T } from './theme';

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
  id: 'en' | 'ln' | 'es';
  /** « Anglais », « Lingala », « Espagnol ». */
  name: string;
  /** « anglais », « lingala » : pour « Français → anglais ». */
  lang: string;
  /** Racine des routes. */
  base: '/anglais' | '/lingala' | '/espagnol';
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
  ...make(enData as unknown as LangData),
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
  TASKS: TASKS_BASE('Écouter l’épisode de la semaine avec la transcription, noter 3 expressions.'),
  ROUTINE: [
    ['10 min', 'Révision : cartes mémoire à voix haute'],
    ['10 min', 'Grammaire : le point de la semaine, 5 phrases à toi'],
    ['15 min', 'Écoute : podcast ou vidéo, puis transcription'],
    ['10 min', 'Oral : préparer la mission, shadowing'],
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
  ...make(lnData as unknown as LangData),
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
  TASKS: TASKS_BASE('Écouter la chanson ou la vidéo de la semaine, noter 3 expressions.'),
  ROUTINE: [
    ['10 min', 'Révision : cartes mémoire à voix haute'],
    ['10 min', 'Grammaire : le point de la semaine, 5 phrases à toi'],
    ['15 min', 'Écoute : chanson ou vidéo en lingala, puis répétition'],
    ['10 min', 'Oral : préparer la mission, shadowing'],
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

export const ES: Course = {
  id: 'es',
  name: 'Espagnol',
  lang: 'espagnol',
  base: '/espagnol',
  storageKey: 'es12',
  ...make(esData as unknown as LangData),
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
  TASKS: TASKS_BASE('Faire l’écoute de la semaine (vidéo ou podcast en espagnol), noter 3 expressions.'),
  ROUTINE: [
    ['10 min', 'Révision : cartes mémoire à voix haute'],
    ['10 min', 'Grammaire : le point de la semaine, 5 phrases à toi'],
    ['15 min', 'Écoute : vidéo ou podcast en espagnol'],
    ['10 min', 'Oral : préparer la mission, shadowing'],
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

export const CourseContext = createContext<Course>(EN);
export const useCourse = () => useContext(CourseContext);
export const useEnColors = (): CourseColors => useCourse().colors;
