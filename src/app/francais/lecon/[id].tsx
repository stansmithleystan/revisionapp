import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Blocks } from '../../../components/Blocks';
import { Button } from '../../../components/ui';
import { useColors } from '../../../lib/colors';
import { lessonById, lessons, SET_PASS, sets, useFrColors } from '../../../lib/francais';
import { useFrProgress } from '../../../lib/frProgress';
import { column } from '../../../lib/screen';

export default function Lecon() {
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = Number(raw);
  const l = lessonById(id);
  const c = useColors();
  const f = useFrColors();
  const router = useRouter();
  const { state, markRead } = useFrProgress();
  const scroll = useRef<ScrollViewInstance>(null);

  // Comme dans le cours d'origine : ouvrir une leçon la marque comme lue.
  useEffect(() => {
    if (l) markRead(l.id);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [l, markRead]);

  if (!l) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={{ color: c.ink }}>Leçon introuvable.</Text>
      </View>
    );
  }

  const i = lessons.indexOf(l);
  const prev = lessons[i - 1];
  const next = lessons[i + 1];
  const practice = sets.filter((s) => s.lesson === l.id);

  return (
    <>
      <Stack.Screen options={{ title: l.id === 0 ? 'Méthode' : l.id === 12 ? 'Fiche mémo' : `Leçon ${l.id}` }} />
      <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]}>
        <Text style={[styles.title, { color: c.ink }]}>{l.title}</Text>
        <Blocks blocks={l.blocks} serif accent={f.heading} quoteBar={f.yellow} strikeColor={f.red} compactTables />

        {practice.length > 0 && (
          <View style={[styles.practice, { backgroundColor: c.card, borderColor: c.line }]}>
            <Text style={[styles.practiceTitle, { color: c.ink }]}>S’entraîner sur cette leçon</Text>
            {practice.map((s) => {
              const best = state.best[s.id];
              const tone =
                best == null
                  ? { bg: c.line, ink: c.ink, text: 'À faire' }
                  : best >= SET_PASS
                    ? { bg: f.okBg, ink: f.ok, text: `${best} %` }
                    : { bg: f.missBg, ink: f.miss, text: `${best} %` };
              return (
                <Pressable
                  key={s.id}
                  onPress={() => router.navigate({ pathname: '/francais/exo/[id]', params: { id: s.id } })}
                  style={({ pressed }) => [
                    styles.set,
                    { backgroundColor: c.bg, borderColor: pressed ? f.heading : c.line },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.setTitle, { color: c.ink }]}>{s.title}</Text>
                    <Text style={{ color: c.mute, fontSize: 14 }}>{s.items.length} questions</Text>
                  </View>
                  <Text style={[styles.badge, { backgroundColor: tone.bg, color: tone.ink }]}>{tone.text}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.nav}>
          {prev && (
            <Button
              ghost
              label="← Leçon précédente"
              onPress={() => router.replace({ pathname: '/francais/lecon/[id]', params: { id: prev.id } })}
            />
          )}
          {next && (
            <Button
              label="Leçon suivante →"
              onPress={() => router.replace({ pathname: '/francais/lecon/[id]', params: { id: next.id } })}
            />
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 60 },
  title: { fontSize: 30, lineHeight: 34, fontWeight: '800', marginBottom: 14 },
  practice: { marginTop: 24, padding: 16, borderRadius: 14, borderWidth: 1, gap: 10 },
  practiceTitle: { fontSize: 18, fontWeight: '800', marginBottom: 2 },
  set: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 12 },
  setTitle: { fontWeight: '700', fontSize: 15.5, lineHeight: 20 },
  badge: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: 'hidden',
  },
  nav: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
});
