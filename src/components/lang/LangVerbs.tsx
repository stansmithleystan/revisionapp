import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { depth, FadeIn, PressScale, Reaction, Sway3D } from '../anim';
import { foldPl, noAcc, norm, okVerb, randomOf, stopSpeech } from '../../lib/anglais';
import { useCourse, useEnColors } from '../../lib/course';
import type { Verb } from '../../lib/anglais';
import { useColors } from '../../lib/colors';
import { useEnProgress } from '../../lib/enProgress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

type Tab = 'table' | 'fam' | 'quiz';

/** Fiche des verbes du cours courant : tableau, familles et quiz. */
export function LangVerbs() {
  const bleed = useBleed(20);
  const c = useColors();
  const e = useEnColors();
  const { verbs, verbsTitle, verbsIntro, FAM } = useCourse();
  const [tab, setTab] = useState<Tab>('table');
  useEffect(() => stopSpeech, []); // coupe la voix en quittant l'écran
  const tabs: [Tab, string][] = [
    ['table', 'Tableau'],
    ['fam', `Les ${Object.keys(FAM).length} familles`],
    ['quiz', 'Quiz'],
  ];
  const head = (
    <View style={[styles.head, { backgroundColor: e.deep }, bleed]}>
      <Text style={styles.h1}>{verbsTitle}</Text>
      <Text style={[styles.sub, { color: e.onDeep }]}>
        {verbs.length} {verbsIntro}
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
  );
  if (tab === 'table') return <Table head={head} />;
  return (
    <ScrollView
      contentContainerStyle={[{ paddingBottom: 48 }, column]}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      {head}
      <View style={styles.wrap}>{tab === 'fam' ? <Families /> : <Quiz />}</View>
    </ScrollView>
  );
}

function FamButtons({ cur, onPick }: { cur: number; onPick: (f: number) => void }) {
  const c = useColors();
  const e = useEnColors();
  const { FAM } = useCourse();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fams}>
      {[0, ...Object.keys(FAM).map(Number)].map((f) => (
        <Pressable
          key={f}
          onPress={() => onPick(f)}
          accessibilityRole="button"
          accessibilityState={{ selected: cur === f }}
          accessibilityHint={f ? FAM[f][0] : undefined}
          style={[styles.fam, { backgroundColor: cur === f ? e.blue : e.soft }]}
        >
          <Text style={[styles.famText, { color: cur === f ? c.bg : c.ink }]}>{f ? `Famille ${f}` : 'Toutes'}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Table({ head }: { head: React.ReactElement }) {
  const c = useColors();
  const e = useEnColors();
  const { verbs, verbSearch, speak, say = (x: string) => x } = useCourse();
  const [q, setQ] = useState('');
  const [fam, setFam] = useState(0);
  // Recherche sans accents ni lettres spéciales du pulaar (« bornaade » trouve « ɓornaade »).
  const plain = (x: string) => noAcc(foldPl(norm(x)));
  const nq = plain(q);
  const rows = verbs.filter((v) => (!fam || v.fam === fam) && (!nq || plain([v.inf, ...v.forms, v.fr].join(' ')).includes(nq)));
  return (
    <FlatList
      data={rows}
      keyExtractor={(v) => v.inf}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[{ paddingBottom: 48 }, column]}
      ListHeaderComponent={
        <>
          {head}
          <View style={styles.wrap}>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={verbSearch}
              placeholderTextColor={c.mute}
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
              accessibilityLabel="Chercher un verbe"
              style={[styles.search, { color: c.ink, borderColor: c.line, backgroundColor: c.bg }]}
            />
            <FamButtons cur={fam} onPick={setFam} />
          </View>
        </>
      }
      ListEmptyComponent={<Text style={[styles.wrap, { color: c.mute }]}>Aucun verbe trouvé.</Text>}
      renderItem={({ item: v, index }) => (
        <View style={[styles.row, { backgroundColor: index % 2 ? e.soft : c.bg, borderBottomColor: c.line }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.forms, { color: c.ink }]}>
              <Text style={{ fontWeight: '800' }}>{v.inf}</Text> – {v.forms.join(' – ')}
            </Text>
            <Text style={{ color: c.mute, fontSize: 14 }}>
              {v.fr} · famille {v.fam}
            </Text>
          </View>
          {speak && (
            <Pressable
              onPress={() => speak([v.inf, ...v.forms].map((x) => say(x).replace(' / ', ', ')).join('. ') + '.')}
              accessibilityRole="button"
              accessibilityLabel={`Écouter ${v.inf}`}
              style={[styles.sp, { borderColor: c.line }]}
            >
              <Text style={{ color: e.blue, fontSize: 13 }}>▶</Text>
            </Pressable>
          )}
        </View>
      )}
    />
  );
}

function Families() {
  const c = useColors();
  const e = useEnColors();
  const { verbs, FAM, verbRules, famOrder, famIntro } = useCourse();
  return (
    <View style={{ paddingTop: 14 }}>
      <Text style={{ color: c.mute, fontSize: 15, lineHeight: 21 }}>{famIntro}</Text>
      {famOrder.map((f) => (
        <FadeIn key={f} style={[styles.fbox, depth, { backgroundColor: e.soft }]}>
          <Text style={[styles.fTitle, { color: c.ink }]}>
            Famille {f} : {FAM[f][0]}
          </Text>
          <Text style={{ color: c.mute, fontSize: 15, marginBottom: 8 }}>{FAM[f][1]}</Text>
          <Text style={{ color: c.ink, fontSize: 15, lineHeight: 27 }}>
            {verbs
              .filter((v) => v.fam === f)
              .map((v, k) => (
                <Text key={v.inf}>
                  {k ? ' · ' : ''}
                  <Text style={{ fontWeight: '700' }}>{v.inf}</Text> – {v.forms.join(' – ')}
                </Text>
              ))}
          </Text>
        </FadeIn>
      ))}
      <View style={[styles.fbox, { backgroundColor: e.soft }]}>
        <Text style={[styles.fTitle, { color: c.ink }]}>{verbRules[0]}</Text>
        <Text style={{ color: c.mute, fontSize: 15, lineHeight: 21 }}>{verbRules[1]}</Text>
      </View>
    </View>
  );
}

function Quiz() {
  const c = useColors();
  const e = useEnColors();
  const { verbs, verbForms, verbQuizNote, speak, verbNz, say = (x: string) => x } = useCourse();
  const { state, setVerb } = useEnProgress();
  const [fam, setFam] = useState(0);
  const [err, setErr] = useState(false);
  const [cur, setCur] = useState<Verb | null>(() => randomOf(verbs));
  // Une case par forme demandée (2 en anglais et en lingala, 3 en espagnol).
  const [ans, setAns] = useState<string[]>(() => verbForms.map(() => ''));
  const [res, setRes] = useState<('ok' | 'accent' | 'ko')[] | null>(null);
  const inputs = useRef<(TextInputInstance | null)[]>([]);
  const blank = () => verbForms.map(() => '');

  const poolFor = (f: number, er: boolean) =>
    verbs.filter((x) => (!f || x.fam === f) && (!er || state.verbs[x.inf] === 0));
  const pool = poolFor(fam, err);
  const sus = verbs.filter((v) => state.verbs[v.inf] === 1).length;
  const errs = verbs.filter((v) => state.verbs[v.inf] === 0).length;
  // Le verbe affiché reste visible après la correction, même s'il sort de la sélection (mode « Mes erreurs »).
  const v = cur && (res || pool.includes(cur)) ? cur : null;

  const next = () => {
    setRes(null);
    setAns(blank());
    setCur(pool.length ? randomOf(pool) : null);
  };
  const check = () => {
    if (!v) return;
    if (res) return next();
    const r = v.forms.map((f, k) => okVerb(ans[k] ?? '', f, verbNz));
    setRes(r);
    setVerb(v.inf, r.every((x) => x === 'ok') ? 1 : 0);
  };
  const pick = (f: number, er: boolean) => {
    const p = poolFor(f, er);
    setFam(f);
    setErr(er);
    setRes(null);
    setAns(blank());
    setCur(p.length ? randomOf(p) : null);
  };

  return (
    <View style={{ paddingTop: 4 }}>
      <FamButtons cur={fam} onPick={(f) => pick(f, err)} />
      <Pressable
        onPress={() => pick(fam, !err)}
        accessibilityRole="button"
        accessibilityState={{ selected: err }}
        style={[styles.fam, { alignSelf: 'flex-start', marginBottom: 14, backgroundColor: err ? e.blue : e.soft }]}
      >
        <Text style={[styles.famText, { color: err ? c.bg : c.ink }]}>Mes erreurs ({errs})</Text>
      </Pressable>
      {!pool.length || !v ? (
        <View style={[styles.empty, { backgroundColor: e.soft }]}>
          <Text style={{ fontFamily: 'Georgia', fontSize: 24, color: c.ink }}>Rien à réviser ici</Text>
          <Text style={{ color: c.mute }}>Aucune erreur enregistrée dans cette sélection.</Text>
        </View>
      ) : (
        <>
          <FadeIn key={v.inf} duration={420} tilt={70}>
            <Sway3D amp={5} style={[styles.qcard, depth, { backgroundColor: e.deep }]}>
              {/* Les verbes japonais (kanji, kana et rōmaji) sont longs : police plus petite. */}
              <Text style={[styles.qbase, v.inf.length > 12 && { fontSize: 30 }]}>{v.inf}</Text>
              <Text style={{ color: e.onDeep, marginTop: 4 }}>
                {v.fr} · famille {v.fam}
              </Text>
              {speak && (
                <Pressable
                  onPress={() => speak(say(v.inf))}
                  style={[styles.say, { backgroundColor: e.ok }]}
                  accessibilityRole="button"
                >
                  <Text style={{ color: T.onAccent, fontWeight: '700' }}>▶ Écouter</Text>
                </Pressable>
              )}
            </Sway3D>
          </FadeIn>
          {verbForms.map((label, k) => {
            const last = k === verbForms.length - 1;
            const r = res?.[k];
            return (
              <Reaction key={label} state={r ? (r === 'ok' ? 'ok' : 'ko') : undefined} style={{ marginTop: 12 }}>
                <Text style={{ fontWeight: '700', color: c.ink, marginBottom: 6 }}>{label}</Text>
                <TextInput
                  ref={(el) => {
                    inputs.current[k] = el;
                  }}
                  value={ans[k] ?? ''}
                  onChangeText={(t) => setAns((a) => a.map((x, i) => (i === k ? t : x)))}
                  editable={!res}
                  autoCorrect={false}
                  autoCapitalize="none"
                  spellCheck={false}
                  returnKeyType={last ? 'done' : 'next'}
                  submitBehavior={last ? 'blurAndSubmit' : 'submit'}
                  onSubmitEditing={() => (last ? check() : inputs.current[k + 1]?.focus())}
                  style={[
                    styles.qin,
                    {
                      color: c.ink,
                      backgroundColor: c.bg,
                      borderColor: r ? (r === 'ok' ? e.ok : e.red) : c.line,
                    },
                  ]}
                />
                {r && (
                  <Text style={{ color: r === 'ok' ? e.ok : e.red, fontWeight: '600', marginTop: 4 }}>
                    {r === 'ok'
                      ? 'Correct'
                      : r === 'accent'
                        ? `Attention à l’accent : ${v.forms[k]}`
                        : `Réponse : ${v.forms[k]}`}
                  </Text>
                )}
              </Reaction>
            );
          })}
          <PressScale onPress={check} style={[styles.go, { backgroundColor: e.blue }]} accessibilityRole="button">
            <Text style={{ color: c.bg, fontWeight: '700', fontSize: 16 }}>{res ? 'Verbe suivant →' : 'Vérifier'}</Text>
          </PressScale>
          <View style={styles.count}>
            <Text style={{ color: c.mute }}>{pool.length} verbes dans la sélection</Text>
            <Text style={{ color: c.mute }}>
              {sus} / {verbs.length} sus
            </Text>
          </View>
          <Text style={{ color: c.mute, fontSize: 13 }}>{verbQuizNote}</Text>
        </>
      )}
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
  search: { borderWidth: 2, borderRadius: 12, minHeight: 46, paddingHorizontal: 12, fontSize: 16, marginTop: 16 },
  fams: { gap: 8, paddingVertical: 12 },
  fam: { borderRadius: 12, minHeight: 40, paddingHorizontal: 14, justifyContent: 'center' },
  famText: { fontWeight: '700', fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  forms: { fontSize: 16 },
  sp: { borderWidth: 1, borderRadius: 10, width: 40, height: 36, alignItems: 'center', justifyContent: 'center' },
  fbox: { borderRadius: 16, padding: 16, marginTop: 14 },
  fTitle: { fontWeight: '800', fontSize: 18, marginBottom: 4 },
  empty: { borderRadius: 18, padding: 28, alignItems: 'center', gap: 6 },
  qcard: { borderRadius: 22, padding: 26, alignItems: 'center' },
  qbase: { color: T.ink, fontFamily: 'Georgia', fontSize: 44 },
  say: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, marginTop: 12 },
  qin: { borderWidth: 2, borderRadius: 12, minHeight: 50, paddingHorizontal: 12, fontSize: 18 },
  go: { borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  count: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 12 },
});
