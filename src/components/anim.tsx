/**
 * Petites animations réutilisables, avec l'API Animated de React Native (aucun module natif).
 * Toutes sont coupées quand l'utilisateur a activé « Réduire les animations ».
 */
import { createContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

/** Faux tant que l'écran de chargement est affiché : les écrans en dessous attendent pour animer leur arrivée. */
export const IntroDone = createContext(true);

/** Vrai si « Réduire les animations » est activé dans les réglages d'accessibilité. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/**
 * Apparition en fondu, avec une légère montée et une bascule en 3D (l'élément se redresse vers l'avant).
 * `delay` permet d'enchaîner plusieurs éléments ; `tilt` règle l'angle de départ (0 pour une simple montée).
 */
export function FadeIn({
  children,
  delay = 0,
  from = 14,
  duration = 420,
  tilt = 16,
  axis = 'x',
  style,
}: {
  children: ReactNode;
  delay?: number;
  from?: number;
  duration?: number;
  tilt?: number;
  /** x : bascule vers l'avant ; y : pivote comme une carte qu'on retourne. */
  axis?: 'x' | 'y';
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [v, delay, duration, reduced]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  const rot = v.interpolate({ inputRange: [0, 1], outputRange: [`${tilt}deg`, '0deg'] });
  const turn = axis === 'x' ? { rotateX: rot } : { rotateY: rot };
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ perspective: 900 }, { translateY }, turn] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Entrée 3D d'un écran entier : la page pivote depuis la droite, comme une page de livre qu'on tourne.
 * Rejouée à chaque fois que l'écran reprend le focus. Utilisée par les navigateurs (screenLayout).
 */
export function Screen3D({
  children,
  navigation,
}: {
  children: ReactNode;
  navigation: { addListener: (type: 'focus', cb: () => void) => () => void };
}) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) return;
    return navigation.addListener('focus', () => {
      v.setValue(0);
      Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 9, bounciness: 5 }).start();
    });
  }, [navigation, v, reduced]);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] }),
        transform: [
          { perspective: 1400 },
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) },
          { rotateY: v.interpolate({ inputRange: [0, 1], outputRange: ['-24deg', '0deg'] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** Délai d'apparition pour le k-ième élément d'une liste (plafonné pour ne pas faire attendre). */
export const stagger = (k: number, step = 60, base = 0) => base + Math.min(k, 10) * step;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable en 3D : il s'enfonce et bascule vers le doigt quand on appuie dessus,
 * comme une carte qu'on presse d'un côté. `tilt` règle l'angle maximal (0 pour un simple enfoncement).
 */
export function PressScale({
  style,
  children,
  scaleTo = 0.97,
  tilt = 9,
  ...props
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  tilt?: number;
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [s] = useState(() => new Animated.Value(1));
  const [rx] = useState(() => new Animated.Value(0));
  const [ry] = useState(() => new Animated.Value(0));
  const size = useRef({ w: 1, h: 1 });
  const spring = (a: Animated.Value, v: number, back: boolean) =>
    Animated.spring(a, { toValue: v, useNativeDriver: true, speed: 30, bounciness: back ? 9 : 0 });
  const press = (x: number, y: number) => {
    const { w, h } = size.current;
    // Bascule vers le point touché : -1 à 1 sur chaque axe.
    const dx = Math.max(-1, Math.min(1, (x / w) * 2 - 1));
    const dy = Math.max(-1, Math.min(1, (y / h) * 2 - 1));
    Animated.parallel([spring(s, scaleTo, false), spring(rx, -dy * tilt, false), spring(ry, dx * tilt, false)]).start();
  };
  const release = () => Animated.parallel([spring(s, 1, true), spring(rx, 0, true), spring(ry, 0, true)]).start();
  const rotateX = rx.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });
  const rotateY = ry.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });
  return (
    <AnimatedPressable
      {...props}
      onLayout={(e) => {
        size.current = { w: e.nativeEvent.layout.width || 1, h: e.nativeEvent.layout.height || 1 };
        props.onLayout?.(e);
      }}
      onPressIn={(e) => {
        if (!reduced && !props.disabled) press(e.nativeEvent.locationX, e.nativeEvent.locationY);
        props.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        release();
        props.onPressOut?.(e);
      }}
      style={[style, { transform: [{ perspective: 700 }, { rotateX }, { rotateY }, { scale: s }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * Réaction à une réponse : un petit « pop » quand l'état passe à `ok`, un tremblement quand il passe à `ko`.
 * À placer autour d'une option de quiz.
 */
export function Reaction({
  state,
  children,
  style,
}: {
  state?: 'ok' | 'ko' | string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const [x] = useState(() => new Animated.Value(0));
  const prev = useRef(state);
  useEffect(() => {
    if (state === prev.current) return;
    prev.current = state;
    if (reduced) return;
    if (state === 'ok') {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.05, duration: 120, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
      ]).start();
    } else if (state === 'ko') {
      const step = (to: number) => Animated.timing(x, { toValue: to, duration: 55, useNativeDriver: true });
      Animated.sequence([step(-8), step(8), step(-6), step(6), step(-3), step(0)]).start();
    }
  }, [state, reduced, scale, x]);
  return <Animated.View style={[style, { transform: [{ translateX: x }, { scale }] }]}>{children}</Animated.View>;
}

/** Barre de progression qui se remplit en douceur jusqu'à `pct` (0 à 100). */
export function AnimatedBar({
  pct,
  color,
  track,
  height = 8,
  style,
}: {
  pct: number;
  color: string;
  track: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const p = Math.max(0, Math.min(100, pct));
  const [w] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      w.setValue(p);
      return;
    }
    const a = Animated.timing(w, {
      toValue: p,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [p, w, reduced]);
  const width = w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  return (
    <Animated.View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: track }, style]}>
      <Animated.View style={{ width, height: '100%', backgroundColor: color }} />
    </Animated.View>
  );
}

/**
 * Carte qui se retourne en 3D : `flipped` montre le verso. Les deux faces occupent la même place.
 */
export function FlipCard({
  flipped,
  front,
  back,
  style,
}: {
  flipped: boolean;
  front: ReactNode;
  back: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [r] = useState(() => new Animated.Value(flipped ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      r.setValue(flipped ? 1 : 0);
      return;
    }
    Animated.spring(r, { toValue: flipped ? 1 : 0, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
  }, [flipped, r, reduced]);
  const frontRot = r.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const backRot = r.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  // Masque la face cachée à mi-course (backfaceVisibility n'est pas fiable partout).
  const frontOp = r.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: [1, 1, 0, 0] });
  const backOp = r.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: [0, 0, 1, 1] });
  return (
    <Animated.View style={style}>
      <Animated.View
        pointerEvents={flipped ? 'none' : 'auto'}
        style={[styles.face, { opacity: frontOp, transform: [{ perspective: 1000 }, { rotateY: frontRot }] }]}
      >
        {front}
      </Animated.View>
      <Animated.View
        pointerEvents={flipped ? 'auto' : 'none'}
        style={[
          styles.face,
          StyleSheet.absoluteFill,
          { opacity: backOp, transform: [{ perspective: 1000 }, { rotateY: backRot }] },
        ]}
      >
        {back}
      </Animated.View>
    </Animated.View>
  );
}

/** Points d'échantillonnage pour simuler sinus et cosinus avec interpolate (pas de maths dans le pilote natif). */
const STEPS = Array.from({ length: 73 }, (_, i) => i * 5); // 0, 5, … 360 degrés
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Prisme 3D qui tourne sur lui-même : chaque face porte un contenu (un mot, une section…).
 * React Native n'a pas de « preserve-3d » : chaque face est placée et pivotée selon l'angle courant,
 * et masquée quand elle passe derrière. Avec 4 faces, c'est un cube.
 */
export function Prism3D({
  faces,
  size = 84,
  height,
  period = 9000,
  tiltX = -14,
}: {
  faces: ReactNode[];
  /** Largeur d'une face. */
  size?: number;
  height?: number;
  /** Durée d'un tour complet, en millisecondes. */
  period?: number;
  /** Inclinaison du prisme vers l'avant, pour le voir un peu d'en haut. */
  tiltX?: number;
}) {
  const reduced = useReducedMotion();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      t.setValue(0);
      return;
    }
    const a = Animated.loop(
      Animated.timing(t, { toValue: 360, duration: period, easing: Easing.linear, useNativeDriver: true }),
    );
    a.start();
    return () => a.stop();
  }, [t, period, reduced]);
  const n = faces.length;
  const step = 360 / n;
  // Distance du centre du prisme au milieu d'une face.
  const apothem = size / (2 * Math.tan(Math.PI / n));
  const h = height ?? size;
  // Vue d'isolement (non aplatie) : sur iOS, un calque tourné en 3D peut passer derrière ses voisins.
  return (
    <View collapsable={false} style={styles.iso}>
      <View
        style={{
          width: Math.max(size, 2 * apothem) * 1.2,
          height: h,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ perspective: 800 }, { rotateX: `${tiltX}deg` }],
        }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {faces.map((face, i) => {
          // Angle de la face i quand la rotation vaut d (sens horaire vu de dessus).
          const ang = (d: number) => -d + i * step;
          const translateX = t.interpolate({
            inputRange: STEPS,
            outputRange: STEPS.map((d) => Math.sin(rad(ang(d))) * apothem),
          });
          const opacity = t.interpolate({
            inputRange: STEPS,
            outputRange: STEPS.map((d) => (Math.cos(rad(ang(d))) > 0.02 ? 1 : 0)),
          });
          const scale = t.interpolate({
            inputRange: STEPS,
            // Les faces de devant paraissent un peu plus grandes (profondeur).
            outputRange: STEPS.map((d) => 0.9 + 0.1 * Math.cos(rad(ang(d)))),
          });
          const rotateY = t.interpolate({ inputRange: STEPS, outputRange: STEPS.map((d) => `${ang(d)}deg`) });
          return (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                width: size,
                height: h,
                opacity,
                transform: [{ perspective: 600 }, { translateX }, { rotateY }, { scale }],
              }}
            >
              {face}
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

/** Balancement 3D lent et continu, pour donner du relief à une carte posée (accueil, écran de chargement). */
export function Sway3D({
  children,
  style,
  amp = 7,
  period = 6000,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Angle maximal, en degrés. */
  amp?: number;
  period?: number;
}) {
  const reduced = useReducedMotion();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return;
    const a = Animated.loop(
      Animated.timing(t, { toValue: 1, duration: period, easing: Easing.linear, useNativeDriver: true }),
    );
    a.start();
    return () => a.stop();
  }, [t, period, reduced]);
  const pts = Array.from({ length: 25 }, (_, i) => i / 24);
  const rotateY = t.interpolate({
    inputRange: pts,
    outputRange: pts.map((p) => `${Math.sin(p * 2 * Math.PI) * amp}deg`),
  });
  const rotateX = t.interpolate({
    inputRange: pts,
    outputRange: pts.map((p) => `${Math.cos(p * 2 * Math.PI) * amp * 0.5}deg`),
  });
  return (
    <View collapsable={false} style={styles.iso}>
      <Animated.View style={[style, { transform: [{ perspective: 900 }, { rotateX }, { rotateY }] }]}>
        {children}
      </Animated.View>
    </View>
  );
}

/** Ombre portée qui détache une carte du fond (relief). */
export const depth = {
  shadowColor: '#000',
  shadowOpacity: 0.45,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 10 },
  elevation: 10,
} as const;

const styles = StyleSheet.create({
  // Une couleur de fond (transparente) force un calque à part entière.
  iso: { backgroundColor: 'transparent', zIndex: 1 },
  track: { overflow: 'hidden' },
  face: { backfaceVisibility: 'hidden' },
});
