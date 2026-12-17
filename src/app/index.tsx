import { useContext, useState } from 'react';
import { useRouter } from 'expo-router';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useAppSize } from '../lib/screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedBar, FadeIn, IntroDone, PressScale } from '../components/anim';
import { Character3D } from '../components/Character3D';
import type { CharacterKind } from '../components/Character3D';
import { themes } from '../lib/content';
import { SECTION, T } from '../lib/theme';
import { EN, ES, JA, LN, PL, SW } from '../lib/course';
import { useLangProgress, weekDone } from '../lib/enProgress';
import { lessons } from '../lib/francais';
import { useFrProgress } from '../lib/frProgress';
import { useProgress } from '../lib/progress';
import { allCards, cardState, MASTERED_BOX } from '../lib/ve';
import { useVeProgress } from '../lib/veProgress';

type Section = {
  href: '/amf' | '/francais' | '/politique' | '/anglais' | '/lingala' | '/espagnol' | '/japonais' | '/pulaar' | '/swahili';
  badge: string;
  /** Couleur vive de la section. */
  color: string;
  /** Fond sombre teinté de la carte. */
  deep: string;
  title: string;
  desc: string;
  pct: number;
  info: string;
};

const AnimatedFlatList = Animated.FlatList<Section>;

const KIND: Record<Section['href'], CharacterKind> = {
  '/amf': 'amf',
  '/francais': 'fr',
  '/politique': 've',
  '/anglais': 'en',
  '/espagnol': 'es',
  '/lingala': 'ln',
  '/japonais': 'ja',
  '/pulaar': 'pl',
  '/swahili': 'sw',
};

/**
 * Accueil : un carrousel 3D de grandes cartes, une par section. On fait glisser les cartes ;
 * celles sur les côtés pivotent et s'éloignent. C'est le seul moyen de changer de section.
 */
export default function Accueil() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useAppSize();
  // Les cartes n'apparaissent qu'une fois l'écran de chargement parti.
  const intro = useContext(IntroDone);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [index, setIndex] = useState(0);
  const amf = useProgress().state;
  const fr = useFrProgress().state;
  const ve = useVeProgress().state;
  const en = useLangProgress('en').state;
  const ln = useLangProgress('ln').state;
  const es = useLangProgress('es').state;
  const ja = useLangProgress('ja').state;
  const pl = useLangProgress('pl').state;
  const sw = useLangProgress('sw').state;

  const secAll = themes.reduce((a, t) => a + t.sections.length, 0);
  const secRead = themes.reduce((a, t) => a + t.sections.filter((_, i) => amf.read[`${t.n}:${i}`]).length, 0);
  const frRead = lessons.filter((l) => fr.read[l.id]).length;
  const cards = allCards();
  const enDone = EN.weeks.filter((w) => weekDone(en, w.n)).length;
  const lnDone = LN.weeks.filter((w) => weekDone(ln, w.n)).length;
  const esDone = ES.weeks.filter((w) => weekDone(es, w.n)).length;
  const jaDone = JA.weeks.filter((w) => weekDone(ja, w.n)).length;
  const plDone = PL.weeks.filter((w) => weekDone(pl, w.n)).length;
  const swDone = SW.weeks.filter((w) => weekDone(sw, w.n)).length;
  const veDone = cards.filter((x) => cardState(ve, x.id).b >= MASTERED_BOX).length;

  const sections: Section[] = [
    {
      href: '/amf',
      deep: T.headAmf,
      badge: 'AMF',
      color: SECTION.amf,
      title: 'Certification AMF',
      desc: '12 thèmes, QCM corrigés et examens blancs.',
      pct: secRead / secAll,
      info: `${secRead}/${secAll} parties lues`,
    },
    {
      href: '/politique',
      deep: T.headVe,
      badge: 'Ve',
      color: SECTION.ve,
      title: 'Vie politique : la Ve République',
      desc: 'De 1958 à nos jours : cours, cartes mémoire, quiz et jeux.',
      pct: veDone / cards.length,
      info: `${veDone}/${cards.length} cartes maîtrisées`,
    },
    {
      href: '/francais',
      deep: T.headFr,
      badge: 'Fr',
      color: SECTION.fr,
      title: 'Français',
      desc: 'Orthographe et grammaire : leçons, exercices et dictées.',
      pct: frRead / lessons.length,
      info: `${frRead}/${lessons.length} leçons lues`,
    },
    {
      href: '/anglais',
      deep: T.headEn,
      badge: 'En',
      color: SECTION.en,
      title: 'Anglais en 12 semaines',
      desc: 'De A2 à B1 : leçons, exercices corrigés, cartes mémoire et verbes irréguliers.',
      pct: enDone / EN.weeks.length,
      info: `${enDone}/${EN.weeks.length} semaines terminées`,
    },
    {
      href: '/espagnol',
      deep: T.headEs,
      badge: 'Es',
      color: SECTION.es,
      title: 'Espagnol en 12 semaines',
      desc: 'De débutant à A2-B1 : leçons, exercices corrigés, cartes mémoire et 89 verbes irréguliers.',
      pct: esDone / ES.weeks.length,
      info: `${esDone}/${ES.weeks.length} semaines terminées`,
    },
    {
      href: '/lingala',
      deep: T.headLn,
      badge: 'Ln',
      color: SECTION.ln,
      title: 'Lingala en 12 semaines',
      desc: 'Du débutant à la conversation : leçons, exercices corrigés, cartes mémoire et conjugaison.',
      pct: lnDone / LN.weeks.length,
      info: `${lnDone}/${LN.weeks.length} semaines terminées`,
    },
    {
      href: '/swahili',
      deep: T.headSw,
      badge: 'Sw',
      color: SECTION.sw,
      title: 'Swahili en 12 semaines',
      desc: 'Le swahili de l’est du Congo : leçons, exercices corrigés, cartes mémoire et conjugaison.',
      pct: swDone / SW.weeks.length,
      info: `${swDone}/${SW.weeks.length} semaines terminées`,
    },
    {
      href: '/pulaar',
      deep: T.headPl,
      badge: 'Pl',
      color: SECTION.pl,
      title: 'Pulaar en 12 semaines',
      desc: 'Pulaar du Fuuta Tooro, du débutant à la conversation : leçons, exercices corrigés, cartes mémoire et conjugaison.',
      pct: plDone / PL.weeks.length,
      info: `${plDone}/${PL.weeks.length} semaines terminées`,
    },
    {
      href: '/japonais',
      deep: T.headJa,
      badge: '日本',
      color: SECTION.ja,
      title: 'Japonais en 12 semaines',
      desc: 'Du grand débutant au JLPT N5 : kana, leçons, exercices corrigés, cartes mémoire et conjugaison.',
      pct: jaDone / JA.weeks.length,
      info: `${jaDone}/${JA.weeks.length} semaines terminées`,
    },
  ];

  // Géométrie du carrousel : la carte centrale occupe ~78 % de la largeur, les voisines dépassent sur les bords.
  const CARD_W = Math.min(340, Math.round(width * 0.78));
  const GAP = 14;
  const STEP = CARD_W + GAP;
  const SIDE = (width - CARD_W) / 2;
  const CARD_H = Math.min(460, Math.max(360, height * 0.52));
  // Le personnage tient au-dessus du titre de la carte, même quand la carte est courte (petit écran, navigateur).
  const CHAR_H = Math.min(200, Math.max(130, CARD_H - 200));
  const cur = sections[index] ?? sections[0];

  return (
    <View style={[styles.root, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 18 }]}>
      {/* Halo de la section au centre : la couleur du fond suit le carrousel. */}
      <Animated.View pointerEvents="none" style={[styles.halo, { backgroundColor: cur.color }]} />
      <View key={intro ? 'shown' : 'behind-splash'} style={{ flex: 1, opacity: intro ? 1 : 0 }}>
        <FadeIn style={styles.head}>
          <View style={styles.logoRow}>
            <View style={styles.logoDot} />
            <Text style={styles.logo}>Ligne AMF</Text>
          </View>
          <Text style={styles.h1}>Que veux-tu réviser ?</Text>
          <Text style={styles.lead}>Fais glisser les cartes, puis touche une section pour l’ouvrir.</Text>
        </FadeIn>

        <FadeIn delay={150} from={40} tilt={0} style={{ height: CARD_H + 30 }}>
          <AnimatedFlatList
            data={sections}
            keyExtractor={(s) => s.href}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={STEP}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: SIDE - GAP / 2, alignItems: 'center' }}
            onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
              useNativeDriver: true,
            })}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) =>
              setIndex(Math.max(0, Math.min(sections.length - 1, Math.round(e.nativeEvent.contentOffset.x / STEP))))
            }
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
                    onPress={() => router.push(s.href)}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.title}. ${s.info}`}
                    style={[
                      styles.card,
                      { width: CARD_W, height: CARD_H, backgroundColor: s.deep, borderColor: s.color },
                    ]}
                  >
                    {/* Personnage 3D de la section, seulement sur la carte du centre (un seul rendu 3D à la fois). */}
                    {i === index && intro ? (
                      <Character3D
                        kind={KIND[s.href]}
                        style={[styles.character, { height: CHAR_H, width: CHAR_H * 0.75 }]}
                      />
                    ) : null}
                    <View style={[styles.cardGlow2, { backgroundColor: s.color }]} />
                    <Animated.View
                      style={[styles.badge, { backgroundColor: s.color, transform: [{ translateX: badgeX }] }]}
                    >
                      <Text style={styles.badgeText}>{s.badge}</Text>
                    </Animated.View>
                    <View style={{ flex: 1 }} />
                    <Text style={styles.cardTitle}>{s.title}</Text>
                    <Text style={styles.cardDesc}>{s.desc}</Text>
                    <AnimatedBar pct={s.pct * 100} color={s.color} track={T.veil} style={{ marginTop: 16 }} />
                    <View style={styles.cardFoot}>
                      <Text style={styles.info}>{s.info}</Text>
                      <View style={[styles.open, { backgroundColor: s.color }]}>
                        <Text style={styles.openText}>Ouvrir →</Text>
                      </View>
                    </View>
                  </PressScale>
                </Animated.View>
              );
            }}
          />
        </FadeIn>

        {/* Points : celui de la carte centrale s'allonge. */}
        <View style={styles.dots}>
          {sections.map((s, i) => {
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
            onPress={() => router.push(cur.href)}
            accessibilityRole="button"
            style={[styles.cta, { backgroundColor: cur.color }]}
          >
            <Text style={styles.ctaText}>Ouvrir : {cur.title}</Text>
          </PressScale>
        </FadeIn>
      </View>
    </View>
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
  head: { paddingHorizontal: 24, marginBottom: 18 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  logoDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: T.teal },
  logo: { color: T.ink, fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  h1: { color: T.ink, fontSize: 34, fontWeight: '900', letterSpacing: -0.8 },
  lead: { color: T.mute, fontSize: 15, lineHeight: 21, marginTop: 6 },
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
    marginHorizontal: 24,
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
});
