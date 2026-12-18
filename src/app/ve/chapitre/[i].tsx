import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Button } from '../../../components/ui';
import { Assoc, Chrono, Flash, VeQuiz } from '../../../components/VeGames';
import { useColors } from '../../../lib/colors';
import { cardsOf, chapters, coursOf, eventsOf, isDue, shuffle, useVeColors } from '../../../lib/ve';
import type { Chapter } from '../../../lib/ve';
import { useVeProgress } from '../../../lib/veProgress';
import { column } from '../../../lib/screen';

const TABS = [
  ['cours', 'Cours'],
  ['cartes', 'Cartes'],
  ['quiz', 'Quiz'],
  ['frise', 'Frise'],
  ['assoc', 'Associer'],
] as const;
type Tab = (typeof TABS)[number][0];

export default function ChapitreVe() {
  const params = useLocalSearchParams<{ i: string; tab?: Tab }>();
  const i = Number(params.i);
  const ch = chapters[i];
  const c = useColors();
  const v = useVeColors();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'cours');
  // Chaque nouvelle partie remonte le composant de jeu avec un nouveau tirage.
  const [round, setRound] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const go = (t: Tab) => {
    setTab(t);
    setRound((r) => r + 1);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  if (!ch) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={{ color: c.ink }}>Chapitre introuvable.</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: ch.t }} />
      <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]} keyboardShouldPersistTaps="handled">
        <Text style={[styles.yr, { color: v.red }]}>{ch.t}</Text>
        <Text style={[styles.title, { color: c.ink }]}>{ch.n}</Text>
        <Text style={{ color: c.mute, fontSize: 15 }}>{ch.who}</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {TABS.map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => go(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === k }}
              style={[
                styles.tab,
                { borderColor: tab === k ? v.blue : c.line, backgroundColor: tab === k ? v.blue : c.bg },
              ]}
            >
              <Text style={{ fontWeight: '700', color: tab === k ? c.bg : c.ink }}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pane key={`${tab}-${round}`} tab={tab} ch={ch} i={i} go={go} restart={() => setRound((r) => r + 1)} />
      </ScrollView>
    </>
  );
}

function Pane({
  tab,
  ch,
  i,
  go,
  restart,
}: {
  tab: Tab;
  ch: Chapter;
  i: number;
  go: (t: Tab) => void;
  restart: () => void;
}) {
  const { state } = useVeProgress();
  // Tirages figés pendant la partie : les cartes dues d'abord, puis les autres.
  const deck = useMemo(() => {
    const all = cardsOf(ch);
    return [...all.filter((x) => isDue(state, x.id)), ...all.filter((x) => !isDue(state, x.id))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch]);
  const quiz = useMemo(() => shuffle(cardsOf(ch)).slice(0, 10), [ch]);
  const evs = useMemo(() => eventsOf(ch), [ch]);

  switch (tab) {
    case 'cours':
      return <Cours ch={ch} go={go} />;
    case 'cartes':
      return <Flash list={deck} onRestart={restart} />;
    case 'quiz':
      return <VeQuiz list={quiz} chapterIndex={i} onRestart={restart} />;
    case 'frise':
      return <Chrono evs={evs} n={5} onRestart={restart} />;
    case 'assoc':
      return <Assoc ch={ch} onRestart={restart} />;
  }
}

function Cours({ ch, go }: { ch: Chapter; go: (t: Tab) => void }) {
  const c = useColors();
  const v = useVeColors();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[styles.sum, { backgroundColor: v.soft, borderColor: c.line }]}
      >
        <Text style={[styles.sumTitle, { color: c.ink }]}>{open ? '▾' : '▸'} Résumé en points clés</Text>
        {open &&
          ch.fiche.map((f, k) => (
            <View key={k} style={styles.li}>
              <Text style={[styles.num, { color: v.red }]}>{k + 1}.</Text>
              <Text style={[styles.body, { color: c.ink, flex: 1 }]}>{f}</Text>
            </View>
          ))}
      </Pressable>

      {coursOf(ch).map((s, k) => (
        <View key={k} style={styles.section}>
          <Text style={[styles.h3, { color: v.blue }]}>{s.h}</Text>
          {s.p ? <Text style={[styles.body, { color: c.ink }]}>{s.p}</Text> : null}
          {s.li?.map((x, j) => {
            const bar = x.indexOf('|');
            return (
              <View key={j} style={styles.li}>
                <Text style={[styles.body, { color: c.ink, width: 14 }]}>•</Text>
                <Text style={[styles.body, { color: c.ink, flex: 1 }]}>
                  {bar > 0 ? (
                    <>
                      <Text style={{ fontWeight: '700' }}>{x.slice(0, bar)}</Text> : {x.slice(bar + 1)}
                    </>
                  ) : (
                    x
                  )}
                </Text>
              </View>
            );
          })}
        </View>
      ))}

      <View style={styles.row}>
        <Button
          label="Passer aux cartes"
          onPress={() => go('cartes')}
          style={{ backgroundColor: v.blue, borderColor: v.blue }}
        />
        <Button ghost label="Faire le quiz" onPress={() => go('quiz')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 60 },
  yr: { fontSize: 14, fontWeight: '800' },
  title: { fontSize: 28, lineHeight: 32, fontWeight: '800', marginTop: 2, marginBottom: 4 },
  tabs: { gap: 8, paddingVertical: 16 },
  tab: { minHeight: 42, paddingHorizontal: 16, borderRadius: 999, borderWidth: 2, justifyContent: 'center' },
  sum: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8, marginBottom: 8 },
  sumTitle: { fontSize: 16, fontWeight: '800' },
  section: { marginTop: 18 },
  h3: { fontSize: 20, fontWeight: '800', marginBottom: 6 },
  body: { fontSize: 16, lineHeight: 25 },
  li: { flexDirection: 'row', gap: 6, marginTop: 4 },
  num: { fontWeight: '800', fontSize: 16, lineHeight: 25, width: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
});
