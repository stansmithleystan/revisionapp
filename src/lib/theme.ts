/**
 * Palette de l'application : thème clair et doux (fond crème, cartes blanches, texte presque noir).
 * Les couleurs de section sont assez soutenues pour se lire sur fond clair et porter du texte blanc.
 * Toutes les couleurs des sections en dérivent : changer une valeur ici la change partout.
 */
export const T = {
  // Fonds et surfaces
  bg: '#F7F5F0', // crème, moins éblouissant qu'un blanc pur
  card: '#FFFFFF', // cartes, blocs
  raised: '#F0EDE6', // surfaces en relief (encadrés, puces)
  line: '#E3DFD6', // bordures, pistes des barres
  rail: '#CBC6BB',
  // Texte
  ink: '#1B1D24', // texte principal
  mute: '#5B6070', // texte secondaire (contraste suffisant sur blanc et sur crème)
  soft: '#4A4F5E', // texte secondaire sur les bandeaux teintés
  onAccent: '#FFFFFF', // texte posé sur une couleur vive
  // Voiles sombres légers (puces et bordures sur les bandeaux clairs)
  veil: 'rgba(27,29,36,0.06)',
  veilLine: 'rgba(27,29,36,0.16)',
  // Accents
  teal: '#0B7F76', // couleur principale
  rose: '#D12E63', // couleur secondaire
  violet: '#6A4BD6',
  amber: '#A85F00',
  mint: '#138A55', // réussite
  sky: '#1D6BC9', // bleu fleuve (Lingala)
  coral: '#C8472A',
  chili: '#C73A22', // rouge piment (Espagnol)
  indigo: '#3A49A8', // indigo (Japonais)
  earth: '#8E4A1C', // terre du Fuuta (Pulaar)
  olive: '#5E7A12', // vert des collines du Kivu (Swahili)
  // Fonds teintés (réponses justes, fausses, à revoir)
  tealBg: '#DDF3F0',
  roseBg: '#FCE4EC',
  amberBg: '#FDF0DA',
  mintBg: '#DDF4E8',
  // Bandeaux d'en-tête de chaque section : pastels, teintés de la couleur de section
  headAmf: '#DDF1EE',
  headVe: '#FBE3EB',
  headFr: '#E9E4FB',
  headEn: '#FBEBD3',
  headLn: '#DCEAFB',
  headEs: '#FBE1DA',
  headJa: '#E4E7F8',
  headPl: '#F6E6D6',
  headSw: '#ECF1DA',
} as const;

/** Couleur de chaque section, partout dans l'app (badges, cartes de l'accueil). */
export const SECTION = {
  amf: T.teal,
  ve: T.rose,
  fr: T.violet,
  en: T.amber,
  ln: T.sky,
  es: T.chili,
  ja: T.indigo,
  pl: T.earth,
  sw: T.olive,
} as const;
