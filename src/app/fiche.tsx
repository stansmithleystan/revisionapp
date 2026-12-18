import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Blocks } from '../components/Blocks';
import { annexSections, introSections } from '../lib/content';
import { useColors } from '../lib/colors';
import { T } from '../lib/theme';
import { column, useBleed } from '../lib/screen';

const SECTIONS = [...introSections, ...annexSections];

export default function Fiche() {
  const bleed = useBleed(20);
  const c = useColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const ys = useRef<number[]>([]);
  return (
    <ScrollView ref={scroll} contentContainerStyle={[{ paddingBottom: 60 }, column]}>
      <View style={[styles.head, { backgroundColor: T.headAmf }, bleed]}>
        <Text style={styles.meta}>À relire la veille de l’examen</Text>
        <Text style={styles.title}>L’examen, les formules et les chiffres clés</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.toc}
        style={{ borderBottomWidth: 1, borderColor: c.line }}
      >
        {SECTIONS.map((s, i) => (
          <Pressable
            key={i}
            onPress={() => scroll.current?.scrollTo({ y: (ys.current[i] ?? 0) - 8, animated: true })}
            style={[styles.chip, { borderColor: c.line }]}
          >
            <Text style={{ color: c.ink, fontSize: 14 }} numberOfLines={1}>
              {s.title}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {SECTIONS.map((s, i) => (
        <View key={i} style={styles.body} onLayout={(e) => (ys.current[i] = e.nativeEvent.layout.y)}>
          <Text style={[styles.h2, { color: c.ink }]}>{s.title}</Text>
          <Blocks blocks={s.blocks} />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { padding: 20, paddingBottom: 24 },
  meta: { color: T.ink, fontWeight: '600', fontSize: 14 },
  title: { color: T.ink, fontSize: 28, lineHeight: 32, fontWeight: '800', marginTop: 8 },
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
  h2: { fontSize: 25, lineHeight: 29, fontWeight: '800', marginTop: 28, marginBottom: 10 },
});
