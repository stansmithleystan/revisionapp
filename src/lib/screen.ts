import { Platform, useWindowDimensions } from 'react-native';

/**
 * Largeur maximale de l'app dans un navigateur : sur ordinateur ou tablette, elle s'affiche
 * dans une colonne de la taille d'un grand téléphone, centrée (conception « mobile first »).
 */
export const WEB_MAX_WIDTH = 480;

/** Taille utile de l'écran de l'app : la fenêtre sur téléphone, la colonne centrale sur grand écran. */
export function useAppSize() {
  const { width, height } = useWindowDimensions();
  return { width: Platform.OS === 'web' ? Math.min(width, WEB_MAX_WIDTH) : width, height };
}
