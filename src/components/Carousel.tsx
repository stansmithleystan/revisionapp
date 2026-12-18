import { useContext, useEffect, useRef, useState } from 'react';
import { useIsFocused, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { Animated, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedBar, FadeIn, IntroDone, PressScale } from './anim';
import { Character3D } from './Character3D';
import type { CarouselItem } from '../lib/sections';
import { CONTENT_MAX_WIDTH, useAppSize, useWide } from '../lib/screen';
import { T } from '../lib/theme';

const AnimatedFlatList = Animated.FlatList<CarouselItem>;

/**
 * Carrousel 3D de grandes cartes (l'accueil et chaque catégorie). On fait glisser les cartes ;
 * celles sur les côtés pivotent et s'éloignent. Toucher une carte ouvre sa page.
 */
export function Carousel({ items, head }: { items: CarouselItem[]; head: React.ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useAppSize();
  const wide = useWide();
  const focused = useIsFocused();
  const list = useRef<FlatList<CarouselItem>>(null);
  // Les cartes n'apparaissent qu'une fois l'écran de chargement parti.
  const intro = useContext(IntroDone);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [index, setIndex] = useState(0);

  // Géométrie du carrousel : la carte centrale occupe ~78 % de la largeur, les voisines dépassent sur les bords.
  const CARD_W = wide ? 380 : Math.min(340, Math.round(width * 0.78));
  const GAP = 14;
  const STEP = CARD_W + GAP;
  const SIDE = (width - CARD_W) / 2;
  const CARD_H = Math.min(460, Math.max(360, height * 0.52));
  // Le personnage tient au-dessus du titre de la carte, même quand la carte est courte (petit écran, navigateur).
  const CHAR_H = Math.min(200, Math.max(130, CARD_H - 200));
  const cur = items[index] ?? items[0];
  const pick = (x: number) => setIndex(Math.max(0, Math.min(items.length - 1, Math.round(x / STEP))));
  // Sur ordinateur : flèches à cliquer et touches ← → du clavier pour passer d'une carte à l'autre.
  const go = (i: number) => {
    const k = Math.max(0, Math.min(items.length - 1, i));
    list.current?.scrollToOffset({ offset: k * STEP, animated: true });
    setIndex(k);
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !focused) return;
    const to = (i: number) => {
      const k = Math.max(0, Math.min(items.length - 1, i));
      list.current?.scrollToOffset({ offset: k * STEP, animated: true });
      setIndex(k);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') to(index + 1);
      else if (e.key === 'ArrowLeft') to(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, STEP, focused]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 18 }]}>
      {/* Halo de la carte au centre : la couleur du fond suit le carrousel. */}
      <Animated.View pointerEvents="none" style={[styles.halo, { backgroundColor: cur.color }]} />
      <View key={intro ? 'shown' : 'behind-splash'} style={{ flex: 1, opacity: intro ? 1 : 0 }}>
        <FadeIn style={styles.head}>{head}</FadeIn>

        <FadeIn delay={150} from={40} tilt={0} style={{ height: CARD_H + 30 }}>
          <AnimatedFlatList
            ref={list}
            data={items}
            keyExtractor={(s) => s.href}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={STEP}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: SIDE - GAP / 2, alignItems: 'center' }}
            onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
              useNativeDriver: true,
              // La carte du centre suit le défilement en direct (sur le web, un glissé à la souris
              // ne déclenche pas toujours onMomentumScrollEnd).
              listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => pick(e.nativeEvent.contentOffset.x),
            })}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => pick(e.nativeEvent.contentOffset.x)}
            renderItem={({ item: s, index: i }) => {
              const range = [(i - 1) * STEP, i * STEP, (i + 1) * STEP];
              // Les cartes voisines pivotent vers le centre, rapetissent, s'assombrissent
              // et se rapprochent pour dépasser sur les bords de l'écran.
              const rotateY = scrollX.interpolate({ inputRange: range, outputRange: ['-38deg', '0deg', '38deg'] });
              const shift = scrollX.interpolate({
                inputRange: range,
                outputRange: [-CARD_W * 0.3, 0, CARD_W * 0.3],
                extrapolate: 'clamp',
              });
              const scale = scrollX.interpolate({
                inputRange: range,
                outputRange: [0.82, 1, 0.82],
                extrapolate: 'clamp',
              });
              const opacity = scrollX.interpolate({
                inputRange: range,
                outputRange: [0.55, 1, 0.55],
                extrapolate: 'clamp',
              });
              // Parallaxe : le badge glisse un peu plus vite que la carte (profondeur).
              const badgeX = scrollX.interpolate({ inputRange: range, outputRange: [40, 0, -40] });
              const flag = !!s.accent;
              const onCard = flag ? T.onAccent : undefined;
              return (
                <Animated.View
                  style={{
                    width: STEP,
                    alignItems: 'center',
                    opacity,
                    transform: [{ perspective: 900 }, { translateX: shift }, { rotateY }, { scale }],
                  }}
                >
                  <PressScale
                    tilt={6}
                    onPress={() => router.push(s.href as Href)}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.title}. ${s.info}`}
                    style={[
                      styles.card,
                      { width: CARD_W, height: CARD_H, backgroundColor: s.deep, borderColor: s.color },
                      // Langues : carte pleine aux couleurs du drapeau, bordure épaisse de sa deuxième couleur.
                      flag && { backgroundColor: s.color, borderColor: s.accent, borderWidth: 4 },
                    ]}
                  >
                    {/* Personnage 3D, seulement sur la carte du centre (un seul rendu 3D à la fois). */}
                    {i === index && intro ? (
                      <Character3D kind={s.kind} style={[styles.character, { height: CHAR_H, width: CHAR_H * 0.75 }]} />
                    ) : null}
                    <View
                      style={[styles.cardGlow2, { backgroundColor: flag ? s.accent : s.color }, flag && { opacity: 0.3 }]}
                    />
                    <Animated.View
                      style={[
                        styles.badge,
                        { backgroundColor: flag ? T.onAccent : s.color, transform: [{ translateX: badgeX }] },
                      ]}
                    >
                      <Text style={[styles.badgeText, flag && { color: s.color }]}>{s.badge}</Text>
                    </Animated.View>
                    <View style={{ flex: 1 }} />
                    <Text style={[styles.cardTitle, onCard && { color: onCard }]}>{s.title}</Text>
                    <Text style={[styles.cardDesc, onCard && { color: onCard, opacity: 0.92 }]}>{s.desc}</Text>
                    <AnimatedBar
                      pct={s.pct * 100}
                      color={s.accent ?? s.color}
                      track={flag ? 'rgba(255,255,255,0.28)' : T.veil}
                      style={{ marginTop: 16 }}
                    />
                    <View style={styles.cardFoot}>
                      <Text style={[styles.info, onCard && { color: onCard }]}>{s.info}</Text>
                      <View style={[styles.open, { backgroundColor: flag ? T.onAccent : s.color }]}>
                        <Text style={[styles.openText, flag && { color: s.color }]}>Ouvrir →</Text>
                      </View>
                    </View>
                  </PressScale>
                </Animated.View>
              );
            }}
          />
          {wide && items.length > 1 ? (
            <>
              <Arrow dir={-1} disabled={index === 0} onPress={() => go(index - 1)} left={SIDE - 70} top={CARD_H / 2 - 10} />
              <Arrow
                dir={1}
                disabled={index === items.length - 1}
                onPress={() => go(index + 1)}
                left={width - SIDE + 14}
                top={CARD_H / 2 - 10}
              />
            </>
          ) : null}
        </FadeIn>

        {/* Points : celui de la carte centrale s'allonge. */}
        <View style={styles.dots}>
          {items.map((s, i) => {
            const range = [(i - 1) * STEP, i * STEP, (i + 1) * STEP];
            const w = scrollX.interpolate({ inputRange: range, outputRange: [1, 3, 1], extrapolate: 'clamp' });
            const o = scrollX.interpolate({ inputRange: range, outputRange: [0.35, 1, 0.35], extrapolate: 'clamp' });
            return (
              <Animated.View
                key={s.href}
                style={[styles.dot, { backgroundColor: s.color, opacity: o, transform: [{ scaleX: w }] }]}
              />
            );
          })}
        </View>

        <View style={{ flex: 1 }} />
        <FadeIn delay={300}>
          <PressScale
            onPress={() => router.push(cur.href as Href)}
            accessibilityRole="button"
            style={[styles.cta, { backgroundColor: cur.color, width: Math.min(420, width - 48) }]}
          >
            <Text style={styles.ctaText}>Ouvrir : {cur.title}</Text>
          </PressScale>
        </FadeIn>
      </View>
    </View>
  );
}

/** Flèche ronde à côté du carrousel (grand écran seulement). */
function Arrow({
  dir,
  disabled,
  onPress,
  left,
  top,
}: {
  dir: 1 | -1;
  disabled: boolean;
  onPress: () => void;
  left: number;
  top: number;
}) {
  return (
    <PressScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Carte précédente' : 'Carte suivante'}
      style={[styles.arrow, { left, top }, disabled && { opacity: 0.3 }]}
    >
      <Text style={styles.arrowText}>{dir < 0 ? '←' : '→'}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.bg, overflow: 'hidden' },
  halo: {
    position: 'absolute',
    width: 520,
    height: 520,
    borderRadius: 260,
    top: 140,
    alignSelf: 'center',
    opacity: 0.1,
  },
  head: { paddingHorizontal: 24, marginBottom: 18, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  card: {
    borderRadius: 32,
    borderWidth: 1.5,
    padding: 24,
    overflow: 'hidden',
  },
  character: { position: 'absolute', top: 10, right: 4, width: 150, height: 200 },
  cardGlow2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    bottom: -90,
    left: -70,
    opacity: 0.12,
  },
  badge: {
    alignSelf: 'flex-start',
    minWidth: 92,
    height: 92,
    borderRadius: 28,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  badgeText: { color: T.onAccent, fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  cardTitle: { color: T.ink, fontSize: 28, lineHeight: 32, fontWeight: '900', letterSpacing: -0.5 },
  cardDesc: { color: T.soft, fontSize: 15, lineHeight: 21, marginTop: 8 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, gap: 10 },
  info: { color: T.soft, fontSize: 13, fontWeight: '700', flex: 1 },
  open: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  openText: { color: T.onAccent, fontWeight: '900', fontSize: 14 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cta: {
    alignSelf: 'center',
    minHeight: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },
  ctaText: { color: T.onAccent, fontWeight: '900', fontSize: 16 },
  arrow: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: T.card,
    borderWidth: 1.5,
    borderColor: T.line,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  arrowText: { color: T.ink, fontSize: 24, fontWeight: '900' },
});
