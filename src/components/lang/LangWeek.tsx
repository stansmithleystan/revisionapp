import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { depth, FadeIn, PressScale, stagger } from '../anim';
import { Blocks } from '../Blocks';
import { EnDeck } from './EnDeck';
import { EnExercises } from './EnExercises';
import { cardKey, stopSpeech } from '../../lib/anglais';
import type { Week } from '../../lib/anglais';
import { useColors } from '../../lib/colors';
import { useCourse, useEnColors } from '../../lib/course';
import { checksOf, exScore, useEnProgress, weekDone, weekPct } from '../../lib/enProgress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

type Tab = 'lesson' | 'cards' | 'track';

/** Une semaine d'un cours de langue : leçon, cartes mémoire, suivi. */
export function LangWeek() {
  const bleed = useBleed(20);
  const { n: raw } = useLocalSearchParams<{ n: string }>();
  const n = Number(raw);
  const w = useCourse().weekByN(n);
  const c = useColors();
  const e = useEnColors();
  const { state } = useEnProgress();
  const [tab, setTab] = useState<Tab>('lesson');
  const scroll = useRef<ScrollViewInstance>(null);
  const [round, setRound] = useState(0);
  const wrapY = useRef(0);

  useEffect(() => stopSpeech, []); // coupe la voix en quittant l'écran

  if (!w) return <Text style={{ padding: 20, color: c.ink }}>Semaine introuvable.</Text>;

  const go = (t: Tab) => {
    setTab(t);
    if (t === 'cards') setRound(round + 1); // nouveau paquet à chaque ouverture
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const tabs: [Tab, string][] = [
    ['lesson', 'Leçon'],
    ['cards', `Cartes (${w.cards.length})`],
    ['track', `Suivi (${weekPct(state, n)} %)`],
  ];

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={[{ paddingBottom: 48 }, column]}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: `Semaine ${n}` }} />
      <View style={[styles.head, { backgroundColor: e.deep }, bleed]}>
        <Text style={styles.h1}>
          Semaine {n} : {w.title}
        </Text>
        <Text style={[styles.tag, { color: e.onDeep }]}>{w.tag}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {tabs.map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => go(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === k }}
              style={[styles.tab, tab === k && { backgroundColor: c.bg }]}
            >
              <Text style={[styles.tabText, { color: tab === k ? c.ink : e.onDeep }]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={styles.wrap} onLayout={(ev) => (wrapY.current = ev.nativeEvent.layout.y)}>
        {tab === 'lesson' && <Lesson w={w} scroll={scroll} wrapY={wrapY} onTrack={() => go('track')} />}
        {tab === 'cards' && (
          <View style={{ paddingTop: 16 }}>
            <EnDeck key={round} initial={w.cards.map((x) => [n, x] as [number, typeof x])} />
          </View>
        )}
        {tab === 'track' && <Track w={w} />}
      </View>
    </ScrollView>
  );
}

function Lesson({
  w,
  scroll,
  wrapY,
  onTrack,
}: {
  w: Week;
  scroll: React.RefObject<ScrollViewInstance | null>;
  wrapY: React.RefObject<number>;
  onTrack: () => void;
}) {
  const c = useColors();
  const e = useEnColors();
  const router = useRouter();
  const C = useCourse();
  const ys = useRef<number[]>([]);
  const hasEx = C.exercisesOf(w.n).length > 0;
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {w.sections.map((s, i) => (
          <Pressable
            key={i}
            onPress={() => scroll.current?.scrollTo({ y: wrapY.current + (ys.current[i] ?? 0), animated: true })}
            style={[styles.chip, { backgroundColor: e.soft }]}
          >
            <Text style={[styles.chipText, { color: c.ink }]}>{s.title.split(' :')[0]}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {w.sections.map((s, i) => (
        <View key={i} onLayout={(ev) => (ys.current[i] = ev.nativeEvent.layout.y)}>
          <FadeIn delay={stagger(i, 80)} tilt={22}>
            <Text style={[styles.h2, { color: e.blue }]}>{s.title}</Text>
            {s.ex && hasEx ? (
              <EnExercises n={w.n} />
            ) : (
              <Blocks
                blocks={s.blocks}
                accent={e.blue}
                quoteBar={e.blue}
                warn={e.red}
                model={e.ok}
                onSpeak={C.speak ?? undefined}
                speakLabel={C.speakLabel}
                speakRun={C.speakRun}
                compactTables
              />
            )}
          </FadeIn>
        </View>
      ))}
      <View style={styles.endnav}>
        {w.n > 1 ? (
          <Pressable
            onPress={() => router.replace(`${C.base}/semaine/${w.n - 1}` as Href)}
            style={[styles.ghost, { borderColor: c.ink }]}
          >
            <Text style={[styles.btnText, { color: c.ink }]}>← Semaine {w.n - 1}</Text>
          </Pressable>
        ) : null}
        <PressScale onPress={onTrack} style={[styles.primary, depth, { backgroundColor: e.blue }]}>
          <Text style={[styles.btnText, { color: c.bg }]}>Cocher mes séances</Text>
        </PressScale>
        {w.n < 12 ? (
          <Pressable
            onPress={() => router.replace(`${C.base}/semaine/${w.n + 1}` as Href)}
            style={[styles.ghost, { borderColor: c.ink }]}
          >
            <Text style={[styles.btnText, { color: c.ink }]}>Semaine {w.n + 1} →</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Track({ w }: { w: Week }) {
  const c = useColors();
  const e = useEnColors();
  const { state, setCheck, setNote } = useEnProgress();
  const C = useCourse();
  const ch = checksOf(state, w.n);
  const sk = w.cards.filter((x) => state.known[cardKey(w.n, x)] === 1).length;
  const x = exScore(state, w.n, C);
  return (
    <View style={{ paddingTop: 20 }}>
      <Text style={[styles.h2, { color: c.ink, marginTop: 0 }]}>Mes séances de la semaine {w.n}</Text>
      <Text style={{ color: c.mute, marginBottom: 8 }}>
        Coche chaque étape une fois faite. La semaine est terminée quand tout est coché.
      </Text>
      {weekDone(state, w.n) && (
        <Text style={[styles.donebox, { backgroundColor: e.ok }]}>
          Semaine {w.n} terminée. {w.n < 12 ? `Passe à la semaine ${w.n + 1} !` : C.lastWeekDone}
        </Text>
      )}
      {C.TASKS.map((t, i) => (
        <PressScale
          key={i}
          tilt={4}
          onPress={() => setCheck(w.n, i, !ch[i])}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: ch[i] }}
          style={[styles.chk, { backgroundColor: e.soft, borderColor: ch[i] ? e.ok : 'transparent' }]}
        >
          <View
            style={[styles.box, { borderColor: ch[i] ? e.ok : c.mute, backgroundColor: ch[i] ? e.ok : 'transparent' }]}
          >
            {ch[i] && <Text style={styles.tick}>✓</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.chkTitle, { color: c.ink }]}>{t[0]}</Text>
            <Text style={[styles.chkText, { color: c.mute }]}>
              {t[1]}
              {i === 6 ? ` Actuellement : ${sk} / ${w.cards.length} cartes sues.` : ''}
              {i === 1 && x.need
                ? ` Exercices complétés et vérifiés : ${x.done} / ${x.need} · ${x.ok} / ${x.tot} bonnes réponses.`
                : ''}
            </Text>
          </View>
        </PressScale>
      ))}
      <Text style={[styles.h2, { color: c.ink }]}>Mon carnet d’erreurs</Text>
      <Text style={{ color: c.mute, fontSize: 13, marginBottom: 8 }}>
        Note ici tes erreurs de la semaine (ta phrase fausse, puis la phrase corrigée). Relis-les avant de passer à la
        semaine suivante.
      </Text>
      <TextInput
        multiline
        value={state.notes[w.n] ?? ''}
        onChangeText={(t) => setNote(w.n, t)}
        placeholder={C.notesExample}
        placeholderTextColor={c.mute}
        textAlignVertical="top"
        style={[styles.notes, { color: c.ink, borderColor: c.line, backgroundColor: c.bg }]}
      />
      <Text style={{ color: c.mute, fontSize: 13, marginTop: 8 }}>
        Ta progression est enregistrée sur ce téléphone.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 16 },
  h1: { color: T.ink, fontFamily: 'Georgia', fontSize: 30, lineHeight: 34 },
  tag: { fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 14 },
  tabs: { gap: 6 },
  tab: {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  tabText: { fontWeight: '700', fontSize: 15 },
  wrap: { paddingHorizontal: 20 },
  chips: { gap: 8, paddingVertical: 14 },
  chip: { borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontWeight: '600', fontSize: 14 },
  h2: { fontFamily: 'Georgia', fontSize: 26, lineHeight: 30, marginTop: 28, marginBottom: 10 },
  endnav: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 30, justifyContent: 'space-between' },
  ghost: { borderWidth: 2, borderRadius: 12, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  primary: { borderRadius: 12, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  btnText: { fontWeight: '700', fontSize: 15 },
  donebox: {
    color: T.onAccent,
    borderRadius: 14,
    padding: 14,
    fontWeight: '700',
    marginVertical: 10,
    overflow: 'hidden',
  },
  chk: { flexDirection: 'row', gap: 14, padding: 14, borderRadius: 14, marginVertical: 5, borderWidth: 2 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  tick: { color: T.onAccent, fontWeight: '900', fontSize: 15 },
  chkTitle: { fontWeight: '700', fontSize: 16 },
  chkText: { fontSize: 14, lineHeight: 20 },
  notes: { borderWidth: 2, borderRadius: 14, padding: 12, minHeight: 140, fontSize: 16 },
});
