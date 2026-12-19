import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Character3D } from '../components/Character3D';
import { HomeLink } from '../components/HomeLink';
import { depth, FadeIn, Prism3D, PressScale, stagger } from '../components/anim';
import { useColors } from '../lib/colors';
import type { Colors } from '../lib/colors';
import { dictees, faultsIn, lessonMark, lessons, SET_PASS, sets, useFrColors } from '../lib/francais';
import type { FrColors } from '../lib/francais';
import { useFrProgress } from '../lib/frProgress';
import { T } from '../lib/theme';
import { column, useBleed } from '../lib/screen';

type Tab = 'lecons' | 'exercices';

export default function Francais() {
  const bleed = useBleed(16);
  const c = useColors();
  const f = useFrColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { state } = useFrProgress();
  const [tab, setTab] = useState<Tab>('lecons');

  const nRead = lessons.filter((l) => state.read[l.id]).length;
  const nPassed = sets.filter((s) => (state.best[s.id] ?? 0) >= SET_PASS).length;
  const nWrong = Object.keys(state.wrong).length;

  return (
    <ScrollView contentContainerStyle={[{ paddingBottom: 32 }, column]}>
      {focused && <StatusBar style="dark" />}
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: f.navy }, bleed]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <HomeLink />
            {/* Prisme 3D : les paires d'homophones les plus courantes. */}
            <View style={styles.prism}>
              <Prism3D
                size={84}
                height={50}
                period={10000}
                faces={HOMOPHONES.map(([w, col]) => (
                  <View key={w} style={[faceStyle, { backgroundColor: col }]}>
                    <Text style={styles.faceText}>{w}</Text>
                  </View>
                ))}
              />
            </View>
          </View>
          {/* Personnage 3D : l'écrivain au béret. */}
          <Character3D kind="fr" style={{ width: 120, height: 156 }} />
        </View>
        <Text style={styles.title}>
          Cours de <Text style={{ color: f.yellow }}>français</Text>
        </Text>
        <Text style={[styles.sub, { color: f.navySoft }]}>
          Orthographe et grammaire : leçons, exercices corrigés, dictées
        </Text>
        <View style={styles.stats}>
          <Stat value={`${nRead}/${lessons.length}`} label="leçons lues" pct={nRead / lessons.length} f={f} />
          <Stat
            value={`${nPassed}/${sets.length}`}
            label="séries réussies (80 % et plus)"
            pct={nPassed / sets.length}
            f={f}
          />
          <Stat value={`${nWrong}`} label="erreurs à revoir" f={f} />
        </View>
        <View style={styles.tabs}>
          {(['lecons', 'exercices'] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t }}
              style={[styles.tab, tab === t && { backgroundColor: c.bg }]}
            >
              <Text style={[styles.tabText, { color: tab === t ? c.ink : f.navySoft }]}>
                {t === 'lecons' ? 'Leçons' : 'Exercices'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.wrap}>
        {tab === 'lecons' ? (
          <>
            <Text style={[styles.h2, { color: c.ink }]}>Les leçons</Text>
            <Text style={[styles.hint, { color: c.mute }]}>
              Lisez une leçon, puis entraînez-vous avec les exercices qui lui sont liés.
            </Text>
            <View style={styles.list}>
              {lessons.map((l, k) => {
                const n = sets.filter((s) => s.lesson === l.id).length;
                return (
                  <FadeIn key={l.id} delay={stagger(k, 45)}>
                    <Item
                      c={c}
                      f={f}
                      mark={lessonMark(l.id)}
                      title={l.title}
                      meta={n ? `${n} série${n > 1 ? 's' : ''} d’exercices` : 'Lecture'}
                      badge={state.read[l.id] ? { text: 'Lue', tone: 'ok' } : { text: 'Non lue', tone: 'none' }}
                      onPress={() => router.navigate({ pathname: '/francais/lecon/[id]', params: { id: l.id } })}
                    />
                  </FadeIn>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <View style={styles.features}>
              <Pressable
                style={({ pressed }) => [
                  styles.feature,
                  depth,
                  { backgroundColor: f.navy, borderWidth: 2, borderColor: f.yellow, opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={() => router.navigate('/francais/assistant')}
              >
                <Text style={styles.featureTitle}>Assistant hors ligne</Text>
                <Text style={[styles.featureSub, { color: f.navySoft }]}>
                  Chercher une règle et faire des séries adaptées à vos erreurs
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.feature,
                  depth,
                  { backgroundColor: f.navy, borderWidth: 1, borderColor: f.heading, opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={() => router.navigate({ pathname: '/francais/exo/[id]', params: { id: 'melange' } })}
              >
                <Text style={styles.featureTitle}>Test mélangé</Text>
                <Text style={[styles.featureSub, { color: f.navySoft }]}>
                  20 questions tirées au hasard dans toutes les séries
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.feature,
                  depth,
                  { backgroundColor: T.roseBg, borderWidth: 1, borderColor: T.rose, opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={() => router.navigate({ pathname: '/francais/exo/[id]', params: { id: 'erreurs' } })}
              >
                <Text style={styles.featureTitle}>Mes erreurs à revoir ({nWrong})</Text>
                <Text style={[styles.featureSub, { color: T.rose }]}>
                  {nWrong
                    ? 'Refaire les questions ratées jusqu’à les réussir'
                    : 'Vos questions ratées apparaîtront ici'}
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.h2, { color: c.ink }]}>Exercices par thème</Text>
            <View style={styles.list}>
              {sets.map((s) => (
                <Item
                  key={s.id}
                  c={c}
                  f={f}
                  mark={String(s.lesson)}
                  title={s.title}
                  meta={`${s.items.length} questions · leçon ${s.lesson}`}
                  badge={scoreBadge(state.best[s.id])}
                  onPress={() => router.navigate({ pathname: '/francais/exo/[id]', params: { id: s.id } })}
                />
              ))}
            </View>

            <Text style={[styles.h2, { color: c.ink }]}>Dictées : trouvez les fautes</Text>
            <View style={styles.list}>
              {dictees.map((d) => (
                <Item
                  key={d.id}
                  c={c}
                  f={f}
                  mark="✎"
                  title={d.title}
                  meta={`${faultsIn(d)} fautes cachées`}
                  badge={scoreBadge(state.dbest[d.id])}
                  onPress={() => router.navigate({ pathname: '/francais/dictee/[id]', params: { id: d.id } })}
                />
              ))}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

type Badge = { text: string; tone: 'ok' | 'mid' | 'none' };
const scoreBadge = (v: number | undefined): Badge =>
  v == null ? { text: 'À faire', tone: 'none' } : { text: `${v} %`, tone: v >= SET_PASS ? 'ok' : 'mid' };

function Stat({ value, label, pct, f }: { value: string; label: string; pct?: number; f: FrColors }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={[styles.statLabel, { color: f.navySoft }]}>{label}</Text>
      {pct != null && (
        <View style={styles.statBar}>
          <View style={{ width: `${Math.round(pct * 100)}%`, height: '100%', backgroundColor: f.yellow }} />
        </View>
      )}
    </View>
  );
}

function Item({
  c,
  f,
  mark,
  title,
  meta,
  badge,
  onPress,
}: {
  c: Colors;
  f: FrColors;
  mark: string;
  title: string;
  meta: string;
  badge: Badge;
  onPress: () => void;
}) {
  const tone =
    badge.tone === 'ok'
      ? { bg: f.okBg, ink: f.ok }
      : badge.tone === 'mid'
        ? { bg: f.missBg, ink: f.miss }
        : { bg: c.line, ink: c.ink };
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.item, { backgroundColor: c.card, borderColor: c.line }]}
    >
      <View style={[styles.num, { backgroundColor: f.heading }]}>
        <Text style={styles.numText}>{mark}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.itemTitle, { color: c.ink }]}>{title}</Text>
        <Text style={[styles.itemMeta, { color: c.mute }]}>{meta}</Text>
      </View>
      <Text style={[styles.badge, { backgroundColor: tone.bg, color: tone.ink }]}>{badge.text}</Text>
    </PressScale>
  );
}

const HOMOPHONES: [string, string][] = [
  ['a / à', T.violet],
  ['et / est', T.amber],
  ['son / sont', T.teal],
  ['ces / ses', T.rose],
  ['ou / où', T.sky],
  ['on / ont', T.mint],
];
const faceStyle = {
  flex: 1,
  borderRadius: 12,
  alignItems: 'center',
  justifyContent: 'center',
  borderWidth: 2,
  borderColor: T.veilLine,
} as const;

const styles = StyleSheet.create({
  prism: { alignItems: 'flex-start', marginTop: 10, marginBottom: 6, marginLeft: -12 },
  faceText: { color: T.onAccent, fontWeight: '900', fontSize: 15 },
  header: { paddingHorizontal: 16 },
  title: { color: T.ink, fontSize: 36, lineHeight: 40, fontWeight: '800' },
  sub: { fontSize: 15, marginTop: 6, marginBottom: 16 },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  stat: { flex: 1, backgroundColor: T.veil, borderRadius: 12, padding: 10 },
  statValue: { color: T.ink, fontSize: 21, fontWeight: '800' },
  statLabel: { fontSize: 12, lineHeight: 15 },
  statBar: { height: 5, backgroundColor: T.veil, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  tabs: { flexDirection: 'row', gap: 4 },
  tab: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  tabText: { fontWeight: '700', fontSize: 16 },
  wrap: { paddingHorizontal: 16, paddingTop: 4 },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 22, marginBottom: 6 },
  hint: { fontSize: 14, marginBottom: 12 },
  list: { gap: 10, marginTop: 6 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    minHeight: 64,
  },
  num: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  numText: { color: T.onAccent, fontWeight: '800', fontSize: 16 },
  itemTitle: { fontWeight: '700', fontSize: 16, lineHeight: 21 },
  itemMeta: { fontSize: 14, marginTop: 2 },
  badge: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: 'hidden',
  },
  features: { gap: 10, marginTop: 18 },
  feature: { borderRadius: 14, padding: 16, minHeight: 84 },
  featureTitle: { color: T.ink, fontSize: 18, fontWeight: '800' },
  featureSub: { fontSize: 14, marginTop: 2 },
});
