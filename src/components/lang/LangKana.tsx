import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { depth, FadeIn, PressScale, Reaction, Sway3D } from '../anim';
import { randomOf, stopSpeech } from '../../lib/anglais';
import { useColors } from '../../lib/colors';
import { useCourse, useEnColors } from '../../lib/course';
import { useEnProgress } from '../../lib/enProgress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

/** Un kana : [signe, lecture en rōmaji (variantes séparées par « / »), série]. « - » marque une case vide. */
type Kana = [string, string, string];
type Tab = 'hira' | 'kata' | 'quiz';

/** Séries du quiz. */
const SETS: Record<string, string> = {
  h: 'Hiragana de base',
  hd: 'Hiragana ゛ ゜',
  hy: 'Hiragana combinés',
  k: 'Katakana de base',
  kd: 'Katakana ゛ ゜',
  ky: 'Katakana combinés',
};
/** Les résultats du quiz sont rangés avec ceux des verbes, sous cette clé. */
const keyOf = (k: Kana) => `kana:${k[0]}`;

/** Japonais : les hiragana et katakana en tableaux, et un quiz de lecture. */
export function LangKana() {
  const bleed = useBleed(20);
  const c = useColors();
  const e = useEnColors();
  const { kana = [] } = useCourse();
  const [tab, setTab] = useState<Tab>('hira');
  useEffect(() => stopSpeech, []); // coupe la voix en quittant l'écran
  const total = kana.filter((k) => k[0] !== '-').length;
  const tabs: [Tab, string][] = [
    ['hira', 'Hiragana'],
    ['kata', 'Katakana'],
    ['quiz', 'Quiz'],
  ];
  return (
    <ScrollView
      contentContainerStyle={[{ paddingBottom: 48 }, column]}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.head, { backgroundColor: e.deep }, bleed]}>
        <Text style={styles.h1}>Hiragana et katakana</Text>
        <Text style={[styles.sub, { color: e.onDeep }]}>
          Les {total} kana du japonais. Commence par les hiragana de base (semaine 1), puis les katakana (semaine 2).
          Objectif : lire chaque signe en moins de 2 secondes.
        </Text>
        <View style={styles.tabs}>
          {tabs.map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === k }}
              style={[styles.tab, tab === k && { backgroundColor: c.bg }]}
            >
              <Text style={[styles.tabText, { color: tab === k ? c.ink : e.onDeep }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.wrap}>
        {tab === 'quiz' ? <Quiz kana={kana} /> : <Tables kana={kana} set={tab === 'hira' ? 'h' : 'k'} />}
      </View>
    </ScrollView>
  );
}

/** Les trois tableaux d'une écriture : signes de base, avec ゛ et ゜, sons combinés. */
function Tables({ kana, set }: { kana: Kana[]; set: 'h' | 'k' }) {
  const c = useColors();
  const e = useEnColors();
  const { speak } = useCourse();
  const { state } = useEnProgress();
  const grid = (s: string, cols: number) => (
    <View style={styles.grid}>
      {kana
        .filter((k) => k[2] === s)
        .map((k, i) => {
          const w = { width: `${100 / cols}%` as const };
          if (k[0] === '-') return <View key={`v${i}`} style={[styles.cell, w]} />;
          const st = state.verbs[keyOf(k)];
          const bg = st === 1 ? T.mintBg : st === 0 ? T.roseBg : c.card;
          const border = st === 1 ? e.ok : st === 0 ? e.red : c.line;
          return (
            <View key={k[0]} style={[styles.cell, w]}>
              <Pressable
                onPress={() => speak?.(k[0])}
                accessibilityRole="button"
                accessibilityLabel={`${k[0]}, ${k[1]}`}
                style={({ pressed }) => [
                  styles.kc,
                  { backgroundColor: bg, borderColor: border, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text style={[styles.kcSign, { color: c.ink }]}>{k[0]}</Text>
                <Text style={[styles.kcRead, { color: c.mute }]}>{k[1]}</Text>
              </Pressable>
            </View>
          );
        })}
    </View>
  );
  return (
    <View style={{ paddingTop: 14 }}>
      <Text style={{ color: c.mute, fontSize: 14 }}>
        {speak ? 'Touche un signe pour l’entendre. ' : ''}Vert = su au quiz, rouge = à revoir.
      </Text>
      <Text style={[styles.h2, { color: e.blue }]}>Les signes de base</Text>
      {grid(set, 5)}
      <Text style={[styles.h2, { color: e.blue }]}>Avec ゛ et ゜</Text>
      {grid(set + 'd', 5)}
      <Text style={[styles.h2, { color: e.blue }]}>Les sons combinés</Text>
      {grid(set + 'y', 3)}
    </View>
  );
}

/** Quiz de lecture : un signe au hasard dans les séries choisies, à écrire en rōmaji. */
function Quiz({ kana }: { kana: Kana[] }) {
  const c = useColors();
  const e = useEnColors();
  const { speak } = useCourse();
  const { state, setVerb } = useEnProgress();
  const [sets, setSets] = useState<string[]>(['h']);
  const [err, setErr] = useState(false);
  const poolFor = (ss: string[], er: boolean) =>
    kana.filter((k) => k[0] !== '-' && ss.includes(k[2]) && (!er || state.verbs[keyOf(k)] === 0));
  const [cur, setCur] = useState<Kana | null>(() => {
    const p = poolFor(['h'], false);
    return p.length ? randomOf(p) : null;
  });
  const [ans, setAns] = useState('');
  const [res, setRes] = useState<boolean | null>(null);

  const pool = poolFor(sets, err);
  const all = kana.filter((k) => k[0] !== '-');
  const sus = all.filter((k) => state.verbs[keyOf(k)] === 1).length;
  const errs = all.filter((k) => state.verbs[keyOf(k)] === 0).length;
  // Le signe reste affiché après la correction, même s'il sort de la sélection (mode « Mes erreurs »).
  const x = cur && (res !== null || pool.includes(cur)) ? cur : null;

  const draw = (p: Kana[], last: Kana | null) => {
    if (!p.length) return null;
    const others = p.filter((k) => k !== last);
    return randomOf(others.length ? others : p);
  };
  const next = () => {
    setRes(null);
    setAns('');
    setCur(draw(pool, cur));
  };
  const check = () => {
    if (!x) return;
    if (res !== null) return next();
    const ok = x[1]
      .split('/')
      .map((s) => s.trim().toLowerCase())
      .includes(ans.trim().toLowerCase());
    setRes(ok);
    setVerb(keyOf(x), ok ? 1 : 0);
    speak?.(x[0]);
  };
  const pick = (ss: string[], er: boolean) => {
    setSets(ss);
    setErr(er);
    setRes(null);
    setAns('');
    setCur(draw(poolFor(ss, er), null));
  };

  return (
    <View style={{ paddingTop: 4 }}>
      <View style={styles.sets}>
        {Object.entries(SETS).map(([k, label]) => {
          const on = sets.includes(k);
          return (
            <Pressable
              key={k}
              onPress={() => pick(on ? sets.filter((s) => s !== k) : [...sets, k], err)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.set, { backgroundColor: on ? e.blue : e.soft }]}
            >
              <Text style={[styles.setText, { color: on ? T.onAccent : c.ink }]}>{label}</Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => pick(sets, !err)}
          accessibilityRole="button"
          accessibilityState={{ selected: err }}
          style={[styles.set, { backgroundColor: err ? e.red : e.soft }]}
        >
          <Text style={[styles.setText, { color: err ? T.onAccent : c.ink }]}>Mes erreurs ({errs})</Text>
        </Pressable>
      </View>
      {!x ? (
        <View style={[styles.empty, { backgroundColor: e.soft }]}>
          <Text style={{ fontFamily: 'Georgia', fontSize: 24, color: c.ink }}>Rien à réviser ici</Text>
          <Text style={{ color: c.mute, textAlign: 'center' }}>
            Choisis au moins une série, ou désactive « Mes erreurs ».
          </Text>
        </View>
      ) : (
        <>
          <FadeIn key={x[0]} duration={420} tilt={70}>
            <Sway3D amp={5} style={[styles.qcard, depth, { backgroundColor: e.deep }]}>
              <Text style={[styles.qsign, { color: c.ink }]}>{x[0]}</Text>
              <Text style={{ color: e.onDeep }}>{SETS[x[2]]}</Text>
            </Sway3D>
          </FadeIn>
          <Reaction state={res === null ? undefined : res ? 'ok' : 'ko'} style={{ marginTop: 14 }}>
            <Text style={{ fontWeight: '700', color: c.ink, marginBottom: 6 }}>Lecture en rōmaji</Text>
            <TextInput
              value={ans}
              onChangeText={setAns}
              editable={res === null}
              autoCorrect={false}
              autoCapitalize="none"
              spellCheck={false}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={check}
              accessibilityLabel="Lecture en rōmaji"
              style={[
                styles.qin,
                {
                  color: c.ink,
                  backgroundColor: c.bg,
                  borderColor: res === null ? c.line : res ? e.ok : e.red,
                },
              ]}
            />
            {res !== null && (
              <Text style={{ color: res ? e.ok : e.red, fontWeight: '600', marginTop: 4 }}>
                {res ? `Correct : ${x[1]}` : `Réponse : ${x[1]}`}
              </Text>
            )}
          </Reaction>
          <PressScale onPress={check} style={[styles.go, { backgroundColor: e.blue }]} accessibilityRole="button">
            <Text style={{ color: T.onAccent, fontWeight: '700', fontSize: 16 }}>
              {res !== null ? 'Signe suivant →' : 'Vérifier'}
            </Text>
          </PressScale>
          <View style={styles.count}>
            <Text style={{ color: c.mute }}>{pool.length} signes dans la sélection</Text>
            <Text style={{ color: c.mute }}>
              {sus} / {all.length} sus
            </Text>
          </View>
          <Text style={{ color: c.mute, fontSize: 13 }}>
            Astuce : dis le son à voix haute avant de taper. Pour し, ち, つ, ふ, les deux écritures sont acceptées (shi
            ou si, chi ou ti…).
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 16 },
  h1: { color: T.ink, fontFamily: 'Georgia', fontSize: 30 },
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
  h2: { fontFamily: 'Georgia', fontSize: 22, marginTop: 20, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  cell: { padding: 3 },
  kc: { borderWidth: 1.5, borderRadius: 12, alignItems: 'center', paddingVertical: 8, minHeight: 64 },
  kcSign: { fontSize: 26, fontWeight: '600' },
  kcRead: { fontSize: 12, marginTop: 2 },
  sets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 12 },
  set: { borderRadius: 12, minHeight: 40, paddingHorizontal: 12, justifyContent: 'center' },
  setText: { fontWeight: '700', fontSize: 13 },
  empty: { borderRadius: 18, padding: 28, alignItems: 'center', gap: 6 },
  qcard: { borderRadius: 22, padding: 22, alignItems: 'center' },
  qsign: { fontSize: 80, lineHeight: 96 },
  qin: { borderWidth: 2, borderRadius: 12, minHeight: 50, paddingHorizontal: 12, fontSize: 18 },
  go: { borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  count: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 12 },
});
