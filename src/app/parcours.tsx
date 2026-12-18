import { Link, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { depth, FadeIn, PressScale, stagger } from '../components/anim';
import { ProgressBar } from '../components/ui';
import {
  allQuestions,
  categoryLabel,
  colorOf,
  getTheme,
  order,
  palette,
  search,
  WEIGHT,
  EXAM_TOTAL,
} from '../lib/content';
import { useColors } from '../lib/colors';
import { useProgress } from '../lib/progress';
import { T } from '../lib/theme';
import { column, useBleed } from '../lib/screen';

const TOTAL_Q = allQuestions().length;

export default function Parcours() {
  const bleed = useBleed(20);
  const c = useColors();
  const router = useRouter();
  const { state } = useProgress();
  const [query, setQuery] = useState('');
  const results = useMemo(() => search(query), [query]);

  const readOf = (n: number) => getTheme(n)!.sections.filter((_, i) => state.read[`${n}:${i}`]).length;
  const readAll = order.reduce((a, n) => a + readOf(n), 0);
  const secAll = order.reduce((a, n) => a + getTheme(n)!.sections.length, 0);
  const nErr = Object.keys(state.err).length;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[{ paddingBottom: 40 }, column]}>
      <View style={[styles.hero, bleed]}>
        <Text style={styles.heroTitle}>Ta ligne de révision AMF, de l’essentiel au secondaire</Text>
        <Text style={styles.heroText}>
          Les 12 thèmes, classés selon leur poids à l’examen. Les questions de catégorie A comptent double dans le
          classement : il en faut 27 bonnes sur 33, tu ne peux presque rien y rater. Pour chaque station : le cours
          complet, puis le QCM corrigé.
        </Text>
        <View style={styles.kpis}>
          <Kpi value={`${readAll}/${secAll}`} label="parties lues" />
          <Kpi value={`${TOTAL_Q}`} label="questions d'entraînement" />
          <Kpi value={`${nErr}`} label="erreurs à revoir" />
          <Kpi value="80 %" label="requis en A et en C" />
        </View>
      </View>

      <View style={styles.wrap}>
        <View style={styles.shortcuts}>
          <Shortcut label="Examen blanc" color={palette.blue} onPress={() => router.navigate('/examen')} />
          <Shortcut
            label={nErr ? `Mes erreurs (${nErr})` : 'Mes erreurs'}
            color={palette.red}
            onPress={() => router.navigate('/erreurs')}
          />
          <Shortcut label="Chiffres clés" color={palette.green} onPress={() => router.navigate('/fiche')} />
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Chercher une notion : PPE, FGDR, SICAV…"
          placeholderTextColor={c.mute}
          accessibilityLabel="Chercher dans le cours"
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCorrect={false}
          style={[styles.search, { borderColor: c.line, color: c.ink, backgroundColor: c.bg }]}
        />
        {query.trim().length >= 2 && (
          <View style={{ marginTop: 8 }}>
            {results.length === 0 ? (
              <Text style={{ color: c.mute, paddingVertical: 10 }}>Aucun résultat dans le cours.</Text>
            ) : (
              results.map((r) => (
                <Link key={`${r.n}-${r.i}`} href={{ pathname: '/theme/[n]', params: { n: r.n, s: r.i } }} asChild>
                  <Pressable style={[styles.res, { borderColor: c.line }]}>
                    <Text style={styles.resTitle}>{r.title}</Text>
                    <Text style={[styles.small, { color: c.mute }]}>
                      Thème {r.n} · {r.themeTitle}
                    </Text>
                    <Text style={[styles.small, { color: c.mute }]} numberOfLines={3}>
                      {r.excerpt}
                    </Text>
                  </Pressable>
                </Link>
              ))
            )}
          </View>
        )}

        <View style={styles.legend}>
          <Legend color={palette.red} label="Thème tout en A" />
          <Legend color={palette.amber} label="Thème mixte A + C" />
          <Legend color={palette.blue} label="Thème tout en C" />
        </View>

        <View style={styles.metro}>
          <View style={[styles.rail, { backgroundColor: c.rail }]} />
          {order.map((n, i) => {
            const t = getTheme(n)!;
            const col = colorOf(n);
            const read = readOf(n);
            const best = state.best[n];
            return (
              <FadeIn key={n} delay={stagger(i, 60)} tilt={30} style={styles.station}>
                <View style={[styles.dot, { borderColor: col, backgroundColor: c.bg }]}>
                  <Text style={[styles.dotText, { color: c.ink }]}>{n}</Text>
                </View>
                <Link href={{ pathname: '/theme/[n]', params: { n } }} asChild>
                  <PressScale
                    // Link (asChild) refuse un tableau de styles : on l'aplatit.
                    style={StyleSheet.flatten([
                      styles.card,
                      depth,
                      { backgroundColor: c.card, borderColor: 'transparent' },
                    ])}
                  >
                    <Text style={[styles.rank, { color: col }]}>Priorité {i + 1} sur 12</Text>
                    <Text style={[styles.cardTitle, { color: c.ink }]}>{t.title}</Text>
                    <View style={styles.meta}>
                      <Text style={[styles.metaText, { color: c.ink, fontWeight: '700' }]}>
                        {WEIGHT[n][0]} questions ({Math.round((WEIGHT[n][0] / EXAM_TOTAL) * 100)} %)
                      </Text>
                      <Text style={[styles.metaText, { color: c.mute }]}>{categoryLabel(n)}</Text>
                      <Text style={[styles.metaText, { color: c.mute }]}>
                        Cours lu : {read}/{t.sections.length}
                      </Text>
                      <Text style={[styles.metaText, { color: c.mute }]}>
                        Meilleur QCM : {best != null ? `${best} %` : 'pas encore fait'}
                      </Text>
                    </View>
                    <View style={{ marginTop: 10 }}>
                      <ProgressBar pct={(read / t.sections.length) * 100} color={col} />
                    </View>
                  </PressScale>
                </Link>
              </FadeIn>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

function Kpi({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

function Shortcut({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.shortcut, { backgroundColor: color, opacity: pressed ? 0.8 : 1 }]}
    >
      <Text style={styles.shortcutText}>{label}</Text>
    </Pressable>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const c = useColors();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={{ color: c.mute, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: T.headAmf, padding: 20, paddingTop: 28, paddingBottom: 28 },
  heroTitle: { color: T.ink, fontSize: 32, lineHeight: 36, fontWeight: '800' },
  heroText: { color: T.ink, opacity: 0.95, fontSize: 16, lineHeight: 24, marginTop: 12 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, rowGap: 14 },
  kpi: { width: '50%' },
  kpiValue: { color: T.ink, fontSize: 28, fontWeight: '800' },
  kpiLabel: { color: T.ink, fontSize: 14 },
  wrap: { paddingHorizontal: 20 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20 },
  shortcut: { paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 999 },
  shortcutText: { color: T.onAccent, fontWeight: '700', fontSize: 15 },
  search: { marginTop: 16, minHeight: 48, fontSize: 16, paddingHorizontal: 16, borderRadius: 999, borderWidth: 2 },
  res: { paddingVertical: 10, borderBottomWidth: 1 },
  resTitle: { color: palette.blue, fontSize: 16, fontWeight: '600' },
  small: { fontSize: 13.5, lineHeight: 19 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 22 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  metro: { marginTop: 16 },
  rail: { position: 'absolute', left: 23, top: 40, bottom: 40, width: 10, borderRadius: 5 },
  station: { flexDirection: 'row', gap: 14, paddingVertical: 10 },
  dot: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontWeight: '800', fontSize: 15 },
  card: { flex: 1, borderRadius: 14, padding: 14, borderWidth: 2 },
  rank: { fontSize: 13, fontWeight: '700' },
  cardTitle: { fontSize: 18, lineHeight: 22, fontWeight: '800', marginTop: 2 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 2, marginTop: 6 },
  metaText: { fontSize: 13.5 },
});
