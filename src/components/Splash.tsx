import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { Prism3D } from './anim';
import { SECTION, T } from '../lib/theme';

/** Durée totale de l'écran de chargement, en millisecondes. */
export const SPLASH_MS = 2000;
const FADE_MS = 250;

const CHIPS = [
  { label: 'AMF', color: SECTION.amf },
  { label: 'Français', color: SECTION.fr },
  { label: 'Ve République', color: SECTION.ve },
  { label: 'Anglais', color: SECTION.en },
  { label: 'Espagnol', color: SECTION.es },
  { label: 'Créole', color: SECTION.cr },
  { label: 'Lingala', color: SECTION.ln },
  { label: 'Laari', color: SECTION.lr },
  { label: 'Pulaar', color: SECTION.pl },
  { label: 'Swahili', color: SECTION.sw },
  { label: 'Japonais', color: SECTION.ja },
  { label: 'Coréen', color: SECTION.ko },
];
/** Faces du prisme 3D : une par section. */
const FACES = [
  ['AMF', SECTION.amf],
  ['Fr', SECTION.fr],
  ['Ve', SECTION.ve],
  ['En', SECTION.en],
  ['Es', SECTION.es],
  ['Cr', SECTION.cr],
  ['Ln', SECTION.ln],
  ['Lr', SECTION.lr],
  ['Pl', SECTION.pl],
  ['Sw', SECTION.sw],
  ['日本', SECTION.ja],
  ['한', SECTION.ko],
] as const;

/**
 * Écran affiché à l'ouverture, sur fond anthracite : halos colorés, logo qui se retourne en 3D,
 * nom, prisme 3D des sections qui tourne, pastilles qui basculent en place, puis fondu.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  const progress = useState(() => new Animated.Value(0))[0];
  const opacity = useState(() => new Animated.Value(1))[0];
  // Le logo arrive en rebondissant, puis le texte et les sections apparaissent l'un après l'autre.
  const pop = useState(() => new Animated.Value(0))[0];
  const text = useState(() => new Animated.Value(0))[0];
  const chips = useState(() => CHIPS.map(() => new Animated.Value(0)))[0];
  // Les halos grossissent lentement en arrière-plan.
  const glow = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 6, bounciness: 12 }),
      Animated.timing(text, { toValue: 1, duration: 450, delay: 250, useNativeDriver: true }),
      Animated.stagger(
        110,
        chips.map((v) => Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 10 })),
      ),
      Animated.timing(glow, {
        toValue: 1,
        duration: SPLASH_MS,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]).start();
  }, [pop, text, chips, glow]);

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: SPLASH_MS - FADE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }),
    ]);
    anim.start(({ finished }) => finished && onDone());
    return () => anim.stop();
  }, [progress, opacity, onDone]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const haloScale = glow.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity }]} accessibilityLabel="Chargement">
      <Animated.View style={[styles.halo, styles.haloTeal, { transform: [{ scale: haloScale }] }]} />
      <Animated.View style={[styles.halo, styles.haloRose, { transform: [{ scale: haloScale }] }]} />

      <Animated.View
        style={{
          opacity: pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: [
            { perspective: 700 },
            { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
            // Le logo arrive de dos et se retourne (demi-tour en 3D), légèrement penché.
            { rotateY: pop.interpolate({ inputRange: [0, 1], outputRange: ['-180deg', '0deg'] }) },
            { rotateX: pop.interpolate({ inputRange: [0, 1], outputRange: ['35deg', '0deg'] }) },
          ],
        }}
      >
        <View style={styles.iconRing}>
          <Image source={require('../../assets/icon.png')} style={styles.icon} />
        </View>
      </Animated.View>

      <Animated.View
        style={{
          alignItems: 'center',
          opacity: text,
          transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        }}
      >
        <Text style={styles.name}>
          Ligne <Text style={{ color: T.teal }}>AMF</Text>
        </Text>
        <Text style={styles.tagline}>Tes révisions, station par station</Text>
        <View style={styles.prism}>
          <Prism3D
            size={66}
            height={46}
            period={3200}
            faces={FACES.map(([label, color]) => (
              <View key={label} style={[styles.face, { backgroundColor: color }]}>
                <Text style={styles.faceText}>{label}</Text>
              </View>
            ))}
          />
        </View>
      </Animated.View>

      <View style={styles.chips}>
        {CHIPS.map((ch, k) => (
          <Animated.View
            key={ch.label}
            style={[
              styles.chip,
              {
                borderColor: ch.color,
                opacity: chips[k],
                // Chaque pastille bascule en place, comme une tuile qui se rabat vers l'avant.
                transform: [
                  { perspective: 500 },
                  { rotateX: chips[k].interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) },
                  { scale: chips[k].interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
                ],
              },
            ]}
          >
            <View style={[styles.chipDot, { backgroundColor: ch.color }]} />
            <Text style={styles.chipText}>{ch.label}</Text>
          </Animated.View>
        ))}
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.bar, { width }]}>
          <View style={styles.barHead} />
        </Animated.View>
      </View>
      <Text style={styles.loading}>Chargement…</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center', zIndex: 10, overflow: 'hidden' },
  halo: { position: 'absolute', width: 420, height: 420, borderRadius: 210 },
  haloTeal: { backgroundColor: T.teal, opacity: 0.1, top: -140, left: -160 },
  haloRose: { backgroundColor: T.rose, opacity: 0.09, bottom: -160, right: -170 },
  prism: { alignItems: 'center', marginTop: 18 },
  face: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.veilLine,
  },
  faceText: { color: T.onAccent, fontSize: 18, fontWeight: '900' },
  iconRing: {
    shadowColor: T.teal,
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    padding: 6,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: T.line,
    backgroundColor: T.card,
    marginBottom: 24,
  },
  icon: { width: 112, height: 112, borderRadius: 26 },
  name: { color: T.ink, fontSize: 34, fontWeight: '900', letterSpacing: -0.5 },
  tagline: { color: T.mute, fontSize: 15, fontWeight: '600', marginTop: 6 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingHorizontal: 24,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: T.card,
  },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { color: T.ink, fontSize: 13, fontWeight: '700' },
  track: {
    width: 200,
    height: 6,
    borderRadius: 3,
    backgroundColor: T.line,
    marginTop: 34,
    overflow: 'hidden',
  },
  bar: { height: 6, borderRadius: 3, backgroundColor: T.teal, alignItems: 'flex-end' },
  barHead: { width: 14, height: 6, borderRadius: 3, backgroundColor: T.rose },
  loading: { color: T.mute, fontSize: 13, marginTop: 10 },
});
