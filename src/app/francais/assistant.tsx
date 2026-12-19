import { Stack, useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { depth, PressScale } from '../../components/anim';
import { FrQuiz } from '../../components/FrQuiz';
import { blockText } from '../../lib/content';
import { useColors } from '../../lib/colors';
import { allDicteeQuestions, allFrQuestions, lessonMark, lessons, useFrColors } from '../../lib/francais';
import type { FrQuestion } from '../../lib/francais';
import { useFrProgress } from '../../lib/frProgress';
import { T } from '../../lib/theme';
import { column } from '../../lib/screen';

type Tab = 'regle' | 'serie';
const SERIES_SIZE = 15;

const fold = (x: string) =>
  x
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'");

/** Les passages des leçons, découpés aux titres, pour la recherche de règles. */
const passages = lessons.flatMap((l) => {
  const out: { lesson: number; title: string; text: string }[] = [];
  let title = l.title;
  let buf: string[] = [];
  const flush = () => {
    if (buf.length) out.push({ lesson: l.id, title, text: buf.join(' ').replace(/\s+/g, ' ') });
    buf = [];
  };
  l.blocks.forEach((b) => {
    if (b.t === 'H' || b.t === 'h') {
      flush();
      title = blockText(b);
    } else buf.push(blockText(b));
  });
  flush();
  return out;
});

const allQuestions = () => [...allFrQuestions(), ...allDicteeQuestions()];
const ALL = allQuestions();

/** Tirage pondéré : les questions ratées sortent six fois plus souvent. */
function draw(pool: FrQuestion[], wrong: Record<string, 1>) {
  const left = pool.map((x) => ({ x, w: wrong[x.k] ? 6 : 1 }));
  const out: FrQuestion[] = [];
  while (out.length < SERIES_SIZE && left.length) {
    let r = Math.random() * left.reduce((s, y) => s + y.w, 0);
    let i = 0;
    while (i < left.length - 1 && (r -= left[i].w) > 0) i++;
    out.push(left[i].x);
    left.splice(i, 1);
  }
  return out;
}

/** Assistant hors ligne du cours de français : recherche dans les règles et séries sur mesure. */
export default function FrAssistant() {
  const c = useColors();
  const f = useFrColors();
  const [tab, setTab] = useState<Tab>('regle');
  const [run, setRun] = useState<{ id: number; qs: FrQuestion[] } | null>(null);

  if (run) {
    return (
      <>
        <Stack.Screen options={{ title: 'Série sur mesure' }} />
        <FrQuiz key={run.id} title="Série sur mesure" questions={run.qs} />
      </>
    );
  }
  return (
    <ScrollView
      contentContainerStyle={[{ paddingBottom: 48 }, column]}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: 'Assistant' }} />
      <View style={[styles.head, { backgroundColor: f.navy }]}>
        <Text style={styles.h1}>Assistant français</Text>
        <Text style={[styles.sub, { color: f.navySoft }]}>
          Fonctionne sans connexion. Il retrouve la règle qui répond à ta question dans les leçons, et prépare des
          séries d’exercices adaptées à tes erreurs.
        </Text>
        <View style={styles.tabs}>
          {(
            [
              ['regle', 'Chercher une règle'],
              ['serie', 'Série sur mesure'],
            ] as [Tab, string][]
          ).map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === k }}
              style={[styles.tab, tab === k && { backgroundColor: c.bg }]}
            >
              <Text style={[styles.tabText, { color: tab === k ? c.ink : f.navySoft }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.wrap}>
        {tab === 'regle' ? <Rules /> : <Series onStart={(qs) => setRun((r) => ({ id: (r?.id ?? 0) + 1, qs }))} />}
      </View>
    </ScrollView>
  );
}

function excerpt(text: string, q: string) {
  const at = fold(text).indexOf(q);
  const start = Math.max(0, at - 70);
  return (start > 0 ? '…' : '') + text.slice(start, at + 140) + (at + 140 < text.length ? '…' : '');
}

function Rules() {
  const c = useColors();
  const f = useFrColors();
  const router = useRouter();
  const [q, setQ] = useState('');
  const dq = fold(useDeferredValue(q).trim());
  const found = useMemo(() => {
    if (dq.length < 2) return null;
    const words = dq.split(/\s+/);
    const has = (t: string) => {
      const ft = fold(t);
      return words.every((w) => ft.includes(w));
    };
    return {
      rules: passages.filter((p) => has(p.title + ' ' + p.text)).slice(0, 12),
      examples: ALL
        .filter((x) => has(x.t.replace('___', x.o[x.a]) + ' ' + x.o.join(' ') + ' ' + x.e))
        .slice(0, 12),
    };
  }, [dq]);
  const first = dq.split(/\s+/)[0] ?? '';

  return (
    <View style={{ paddingTop: 16, gap: 10 }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Ex. : a ou à, participe passé, quel que"
        placeholderTextColor={c.mute}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        accessibilityLabel="Question d’orthographe"
        style={[styles.search, { color: c.ink, borderColor: c.line, backgroundColor: c.bg }]}
      />
      {!found ? (
        <Text style={{ color: c.mute, fontSize: 14, lineHeight: 20 }}>
          Tape les mots qui te font hésiter : l’assistant affiche les passages des leçons qui en parlent et des
          exemples corrigés.
        </Text>
      ) : !found.rules.length && !found.examples.length ? (
        <Text style={{ color: c.mute, fontSize: 14 }}>Rien dans les leçons sur ce sujet. Essaie un autre mot.</Text>
      ) : (
        <>
          {found.rules.length > 0 && <Text style={[styles.h2, { color: c.ink }]}>Dans les leçons</Text>}
          {found.rules.map((p, i) => (
            <PressScale
              key={`${p.lesson}-${i}`}
              onPress={() => router.navigate({ pathname: '/francais/lecon/[id]', params: { id: p.lesson } })}
              accessibilityRole="button"
              style={[styles.card, depth, { backgroundColor: c.card, borderColor: c.line }]}
            >
              <Text style={{ color: f.heading, fontWeight: '800', fontSize: 13 }}>
                Leçon {lessonMark(p.lesson)} · {p.title}
              </Text>
              <Text style={{ color: c.ink, fontSize: 15, lineHeight: 21 }}>{excerpt(p.text, first)}</Text>
              <Text style={{ color: f.heading, fontSize: 13, fontWeight: '700' }}>Ouvrir la leçon →</Text>
            </PressScale>
          ))}
          {found.examples.length > 0 && <Text style={[styles.h2, { color: c.ink }]}>Exemples corrigés</Text>}
          {found.examples.map((x) => {
            const [pre, post] = x.t.split('___');
            return (
              <View key={x.k} style={[styles.card, { backgroundColor: f.okBg, borderColor: f.ok }]}>
                <Text style={{ color: c.ink, fontSize: 16, lineHeight: 23 }}>
                  {pre}
                  <Text style={{ fontWeight: '800', color: f.ok }}>{x.o[x.a]}</Text>
                  {post}
                </Text>
                <Text style={{ color: c.mute, fontSize: 14, lineHeight: 20 }}>{x.e}</Text>
              </View>
            );
          })}
        </>
      )}
    </View>
  );
}

function Series({ onStart }: { onStart: (qs: FrQuestion[]) => void }) {
  const c = useColors();
  const f = useFrColors();
  const { state } = useFrProgress();
  const [picked, setPicked] = useState<number[]>([]);
  const [weakOnly, setWeakOnly] = useState(false);
  const all = ALL;
  const withLessons = [...new Set(all.map((x) => x.lesson))].sort((a, b) => a - b);
  const pool = all.filter((x) => (!picked.length || picked.includes(x.lesson)) && (!weakOnly || state.wrong[x.k]));
  const nWrong = pool.filter((x) => state.wrong[x.k]).length;

  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const chip = (label: string, on: boolean, onPress: () => void, key: string) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.chip, { backgroundColor: on ? f.navy : c.card, borderColor: on ? f.heading : c.line }]}
    >
      <Text style={{ color: on ? T.ink : c.ink, fontWeight: '700', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ paddingTop: 16, gap: 12 }}>
      <Text style={[styles.h2, { color: c.ink }]}>Thèmes</Text>
      <View style={styles.chips}>
        {chip('Tous', !picked.length, () => setPicked([]), 'all')}
        {withLessons.map((id) =>
          chip(
            id === 12 ? 'Fautes des dictées' : (lessons.find((l) => l.id === id)?.title ?? `Leçon ${id}`),
            picked.includes(id),
            () => toggle(id),
            String(id),
          ),
        )}
      </View>
      {chip(`Seulement mes erreurs (${nWrong})`, weakOnly, () => setWeakOnly((w) => !w), 'weak')}
      <Text style={{ color: c.mute, fontSize: 13 }}>
        {pool.length} questions possibles, dont {nWrong} ratées : elles sortent en priorité.
      </Text>
      <PressScale
        onPress={() => pool.length && onStart(draw(pool, state.wrong))}
        disabled={!pool.length}
        style={[styles.go, depth, { backgroundColor: f.red, opacity: pool.length ? 1 : 0.5 }]}
        accessibilityRole="button"
      >
        <Text style={{ color: T.onAccent, fontWeight: '800', fontSize: 16 }}>
          Lancer une série de {Math.min(SERIES_SIZE, pool.length)}
        </Text>
      </PressScale>
      <Text style={{ color: c.mute, fontSize: 13, lineHeight: 19 }}>
        Les fautes des dictées deviennent aussi des questions : la phrase, la bonne forme et la forme fautive.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 16 },
  h1: { color: T.ink, fontFamily: 'Georgia', fontSize: 32 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 14 },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  tabText: { fontWeight: '700', fontSize: 15 },
  wrap: { paddingHorizontal: 20 },
  search: { borderWidth: 2, borderRadius: 12, minHeight: 46, paddingHorizontal: 12, fontSize: 16 },
  h2: { fontFamily: 'Georgia', fontSize: 22, marginTop: 6 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 12, minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start' },
  go: { borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
