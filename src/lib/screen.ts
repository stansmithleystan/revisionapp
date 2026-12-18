import { Platform, useWindowDimensions } from 'react-native';

/**
 * Largeur maximale de l'app dans un navigateur. Sur téléphone, l'app prend tout l'écran (mobile first) ;
 * sur ordinateur, elle s'étend jusqu'à cette largeur, centrée.
 */
export const WEB_MAX_WIDTH = 1280;

/**
 * Largeur maximale du contenu à lire (leçons, exercices, listes) : au-delà, les lignes deviennent
 * trop longues à suivre. Sur téléphone, l'écran est plus étroit : la limite ne change rien.
 */
export const CONTENT_MAX_WIDTH = 760;

/** À partir de cette largeur de fenêtre, on considère qu'on est sur un grand écran (ordinateur, tablette). */
export const WIDE_BREAKPOINT = 900;

/** Style à mettre dans le contentContainerStyle d'un ScrollView : le contenu reste dans une colonne centrée. */
export const column = { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' } as const;

/** Taille utile de l'écran de l'app : la fenêtre, plafonnée à la largeur maximale sur le web. */
export function useAppSize() {
  const { width, height } = useWindowDimensions();
  return { width: Platform.OS === 'web' ? Math.min(width, WEB_MAX_WIDTH) : width, height };
}

/** Largeur de la colonne de contenu (pour dimensionner tableaux et cartes à l'intérieur). */
export function useContentWidth() {
  return Math.min(useAppSize().width, CONTENT_MAX_WIDTH);
}

/** Vrai sur un grand écran (ordinateur, tablette en paysage). */
export function useWide() {
  return useAppSize().width >= WIDE_BREAKPOINT;
}

/**
 * Bandeau « pleine largeur » dans une colonne centrée : sur grand écran, le fond du bandeau
 * s'étend jusqu'aux bords de l'app, son contenu reste aligné sur la colonne.
 * `pad` : la marge horizontale intérieure du bandeau sur téléphone.
 */
export function useBleed(pad = 0) {
  const x = Math.max(0, (useAppSize().width - CONTENT_MAX_WIDTH) / 2);
  return x ? { marginHorizontal: -x, paddingHorizontal: pad + x } : null;
}
