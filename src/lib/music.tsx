/**
 * Bande son : un morceau par catégorie et un par langue (fichiers de assets/music) : des enregistrements de
 * Geoff Harvey (Purple Planet Music) sous licence CC BY 4.0, préparés par scripts/music/real.py (crédits sur l'accueil).
 * Les anciennes boucles synthétisées se refont avec scripts/music/compose.py. La musique suit la page ouverte, change en fondu, joue moins fort dans
 * les leçons et les exercices, et se coupe le temps d'une lecture à voix haute.
 * Un bouton ♪ l'active ou la coupe ; le choix est mémorisé sur l'appareil.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T } from './theme';

const TRACKS = {
  accueil: require('../../assets/music/accueil.m4a'),
  finance: require('../../assets/music/finance.m4a'),
  culture: require('../../assets/music/culture.m4a'),
  grammaire: require('../../assets/music/grammaire.m4a'),
  en: require('../../assets/music/en.m4a'),
  es: require('../../assets/music/es.m4a'),
  ln: require('../../assets/music/ln.m4a'),
  sw: require('../../assets/music/sw.m4a'),
  pl: require('../../assets/music/pl.m4a'),
  lr: require('../../assets/music/lr.m4a'),
  ko: require('../../assets/music/ko.m4a'),
  cr: require('../../assets/music/cr.m4a'),
  ja: require('../../assets/music/ja.m4a'),
} as const;
type TrackId = keyof typeof TRACKS;

const KEY = 'music';
/** Volume normal, et volume dans les leçons et exercices. */
const LOUD = 0.35;
const QUIET = 0.12;

const BY_BASE: Record<string, TrackId> = {
  amf: 'finance',
  parcours: 'finance',
  theme: 'finance',
  qcm: 'finance',
  examen: 'finance',
  erreurs: 'finance',
  fiche: 'finance',
  politique: 'culture',
  ve: 'culture',
  francais: 'grammaire',
  anglais: 'en',
  espagnol: 'es',
  lingala: 'ln',
  laari: 'lr',
  coreen: 'ko',
  creole: 'cr',
  swahili: 'sw',
  pulaar: 'pl',
  japonais: 'ja',
};
const BY_CATEGORY: Record<string, TrackId> = { finance: 'finance', culture: 'culture', grammaire: 'grammaire' };

/** Le morceau d'une page, et s'il faut jouer moins fort (leçon, exercice, quiz). */
export function trackFor(path: string): { id: TrackId; quiet: boolean } {
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'categorie') return { id: BY_CATEGORY[parts[1]] ?? 'accueil', quiet: false };
  const id = BY_BASE[parts[0] ?? ''] ?? 'accueil';
  const study = parts.length >= 2 || ['theme', 'qcm', 'examen', 'erreurs', 'fiche'].includes(parts[0] ?? '');
  return { id, quiet: study };
}

// ---------- Lecture à voix haute : la musique se tait pendant ce temps ----------
let speaking = false;
const speakListeners = new Set<() => void>();
/** Appelé par la synthèse vocale au début et à la fin d'une lecture. */
export function setSpeaking(on: boolean) {
  speaking = on;
  speakListeners.forEach((f) => f());
}

/** Lecteur de la bande son et bouton ♪, à placer une fois au-dessus de la navigation. */
export function Music() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [, setTick] = useState(0);
  const player = useRef<AudioPlayer | null>(null);
  const current = useRef<TrackId | null>(null);
  const fade = useRef<ReturnType<typeof setInterval> | null>(null);
  const { id, quiet } = trackFor(path);
  const target = !enabled || speaking ? 0 : quiet ? QUIET : LOUD;

  // Choix mémorisé (activée par défaut).
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setEnabled(v !== 'off'))
      .catch(() => setEnabled(true));
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(
      () => {},
    );
    const onSpeak = () => setTick((x) => x + 1);
    speakListeners.add(onSpeak);
    return () => {
      speakListeners.delete(onSpeak);
      if (fade.current) clearInterval(fade.current);
      player.current?.remove();
      player.current = null;
    };
  }, []);

  // Fondu du volume vers une valeur, puis une action (changer de morceau, mettre en pause).
  const rampTo = (to: number, ms: number, then?: () => void) => {
    const p = player.current;
    if (!p) return;
    if (fade.current) clearInterval(fade.current);
    const from = p.volume;
    const steps = Math.max(1, Math.round(ms / 40));
    let k = 0;
    fade.current = setInterval(() => {
      k++;
      p.volume = from + ((to - from) * k) / steps;
      if (k >= steps) {
        if (fade.current) clearInterval(fade.current);
        fade.current = null;
        then?.();
      }
    }, 40);
  };

  // Morceau de la page, volume et marche/arrêt.
  useEffect(() => {
    if (enabled === null) return;
    if (!enabled) {
      if (player.current?.playing) rampTo(0, 300, () => player.current?.pause());
      return;
    }
    if (!player.current) {
      const p = createAudioPlayer(TRACKS[id]);
      p.loop = true;
      p.volume = 0;
      player.current = p;
      current.current = id;
      p.play();
      rampTo(target, 800);
      return;
    }
    const p = player.current;
    if (current.current !== id) {
      // Changement de morceau en fondu.
      rampTo(0, 350, () => {
        p.replace(TRACKS[id]);
        p.loop = true;
        current.current = id;
        p.play();
        rampTo(target, 700);
      });
      return;
    }
    if (!p.playing) p.play();
    rampTo(target, target === 0 ? 150 : 500);
  }, [enabled, id, target]);

  // Navigateur : le son ne peut démarrer qu'après un geste ; on relance à la première touche.
  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled || typeof document === 'undefined') return;
    const kick = () => {
      if (player.current && !player.current.playing) player.current.play();
    };
    document.addEventListener('pointerdown', kick, true);
    document.addEventListener('keydown', kick, true);
    return () => {
      document.removeEventListener('pointerdown', kick, true);
      document.removeEventListener('keydown', kick, true);
    };
  }, [enabled]);

  if (enabled === null) return null;
  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    AsyncStorage.setItem(KEY, next ? 'on' : 'off').catch(() => {});
  };
  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled }}
      accessibilityLabel={enabled ? 'Couper la musique' : 'Activer la musique'}
      hitSlop={8}
      style={({ pressed }) => [
        styles.btn,
        { top: insets.top + 8, opacity: pressed ? 0.7 : 1 },
        !enabled && styles.off,
      ]}
    >
      <Text style={[styles.icon, !enabled && { color: T.mute }]}>♪</Text>
      {!enabled && <Text style={styles.slash}>╱</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    position: 'absolute',
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: T.line,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 50,
  },
  off: { backgroundColor: 'rgba(240,237,230,0.92)' },
  icon: { fontSize: 18, fontWeight: '800', color: T.ink, marginTop: -1 },
  slash: { position: 'absolute', fontSize: 22, color: T.rose, fontWeight: '900' },
});
