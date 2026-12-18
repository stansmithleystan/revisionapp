import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Blocks } from '../../components/Blocks';
import { Button } from '../../components/ui';
import { categoryLabel, colorOf, getTheme, onColorOf, order, palette, priorityOf, WEIGHT } from '../../lib/content';
import { useColors } from '../../lib/colors';
import { useProgress } from '../../lib/progress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

export default function ThemeScreen() {
  const bleed = useBleed(20);
  const params = useLocalSearchParams<{ n: string; s?: string }>();
  const n = Number(params.n);
  const t = getTheme(n);
  const c = useColors();
  const router = useRouter();
  const { state, toggleRead } = useProgress();
  const scroll = useRef<ScrollViewInstance>(null);
  const ys = useRef<number[]>([]);
  const target = params.s != null ? Number(params.s) : null;
  const jumped = useRef(false);

  // Arrivée depuis la recherche : on descend à la partie trouvée une fois sa position connue.
  const onSectionLayout = (i: number, y: number) => {
    ys.current[i] = y;
    if (target === i && !jumped.current) {
      jumped.current = true;
      setTimeout(() => scroll.current?.scrollTo({ y: y - 8, animated: false }), 0);
    }
  };
  useEffect(() => {
    jumped.current = false;
  }, [n, target]);

  if (!t) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={{ color: c.ink }}>Thème introuvable.</Text>
      </View>
    );
  }

  const col = colorOf(n);
  const on = onColorOf(n);
  const k = order.indexOf(n);
  const nextN = k < order.length - 1 ? order[k + 1] : null;

  return (
    <>
      <Stack.Screen
        options={{
          title: `Thème ${n}`,
          headerStyle: { backgroundColor: col },
          headerTintColor: on,
          headerShadowVisible: false,
        }}
      />
      <ScrollView ref={scroll} contentContainerStyle={[{ paddingBottom: 60 }, column]}>
        <View style={[styles.head, { backgroundColor: col }, bleed]}>
          <Text style={[styles.meta, { color: on }]}>
            Priorité {priorityOf(n)} sur 12 · {WEIGHT[n][0]} questions · {categoryLabel(n)}
          </Text>
          <Text style={[styles.title, { color: on }]}>{t.title}</Text>
          <View style={styles.tabs}>
            <View style={[styles.tab, { borderColor: on, backgroundColor: on }]}>
              <Text style={[styles.tabText, { color: col }]}>Cours</Text>
            </View>
            <Pressable
              onPress={() => router.navigate(`/qcm/${n}`)}
              accessibilityRole="button"
              style={[styles.tab, { borderColor: on }]}
            >
              <Text style={[styles.tabText, { color: on }]}>QCM ({t.qcm.length})</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toc}
          style={{ borderBottomWidth: 1, borderColor: c.line }}
        >
          {t.sections.map((s, i) => {
            const done = !!state.read[`${n}:${i}`];
            return (
              <Pressable
                key={i}
                onPress={() => scroll.current?.scrollTo({ y: (ys.current[i] ?? 0) - 8, animated: true })}
                style={[styles.chip, { borderColor: done ? palette.green : c.line }]}
              >
                <Text style={{ color: c.ink, fontSize: 14 }} numberOfLines={1}>
                  {done ? '✓ ' : ''}
                  {s.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.body}>
          {t.intro.length > 0 && (
            <View style={[styles.intro, { borderLeftColor: col }]}>
              <Blocks blocks={t.intro} />
            </View>
          )}
        </View>

        {t.sections.map((s, i) => {
          const done = !!state.read[`${n}:${i}`];
          return (
            <View key={i} style={styles.body} onLayout={(e) => onSectionLayout(i, e.nativeEvent.layout.y)}>
              <Text style={[styles.h2, { color: c.ink }]}>{s.title}</Text>
              <Blocks blocks={s.blocks} />
              <Pressable
                onPress={() => toggleRead(n, i)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                style={[
                  styles.mark,
                  { borderColor: palette.green, backgroundColor: done ? palette.green : 'transparent' },
                ]}
              >
                <Text style={{ fontWeight: '700', color: done ? T.onAccent : c.ink }}>
                  {done ? '✓ Partie lue' : 'Marquer comme lue'}
                </Text>
              </Pressable>
            </View>
          );
        })}

        <View style={[styles.body, styles.next]}>
          <Button label="Faire le QCM du thème" onPress={() => router.navigate(`/qcm/${n}`)} />
          {nextN != null && (
            <Button
              ghost
              label={`Station suivante : thème ${nextN}`}
              onPress={() => router.replace({ pathname: '/theme/[n]', params: { n: nextN } })}
            />
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22 },
  meta: { fontWeight: '600', fontSize: 14 },
  title: { fontSize: 28, lineHeight: 32, fontWeight: '800', marginTop: 8 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 18 },
  tab: { minHeight: 44, paddingHorizontal: 18, borderRadius: 999, borderWidth: 2, justifyContent: 'center' },
  tabText: { fontWeight: '700', fontSize: 15 },
  toc: { gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  chip: {
    borderWidth: 2,
    borderRadius: 999,
    paddingHorizontal: 12,
    minHeight: 38,
    justifyContent: 'center',
    maxWidth: 260,
  },
  body: { paddingHorizontal: 20 },
  intro: { borderLeftWidth: 6, paddingLeft: 14, marginTop: 20 },
  h2: { fontSize: 25, lineHeight: 29, fontWeight: '800', marginTop: 28, marginBottom: 10 },
  mark: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  next: { gap: 12, marginTop: 24 },
});
