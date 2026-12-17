import { T } from './theme';

/** Couleurs de base. L'application est en thème clair, quel que soit le réglage du téléphone. */
const light = {
  bg: T.bg as string,
  ink: T.ink as string,
  mute: T.mute as string,
  line: T.line as string,
  card: T.card as string,
  rail: T.rail as string,
};
export type Colors = typeof light;

export function useColors(): Colors {
  return light;
}
