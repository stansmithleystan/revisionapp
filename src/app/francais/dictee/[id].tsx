import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Button } from '../../../components/ui';
import { useColors } from '../../../lib/colors';
import { dicteeById, useFrColors } from '../../../lib/francais';
import type { Dictee } from '../../../lib/francais';
import { useFrProgress } from '../../../lib/frProgress';
import { T } from '../../../lib/theme';
import { column } from '../../../lib/screen';

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

/** Un mot du texte (éventuellement fautif) ou une espace. */
type Tok = { sp: string } | { w: string; fix?: string; e?: string; n?: number };

function tokenize(d: Dictee): { toks: Tok[]; faults: number } {
  const toks: Tok[] = [];
  let n = 0;
  d.parts.forEach((p) => {
    if (typeof p === 'string') {
      p.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        toks.push(/^\s+$/.test(w) ? { sp: w } : { w });
      });
    } else {
      toks.push({ w: p[0], fix: p[1], e: p[2], n: ++n });
    }
  });
  return { toks, faults: n };
}

export default function DicteeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = dicteeById(id);
  const [round, setRound] = useState(0);
  if (!d) return null;
  return (
    <>
      <Stack.Screen options={{ title: 'Dictée' }} />
      <DicteeRun key={round} d={d} onRestart={() => setRound((r) => r + 1)} />
    </>
  );
}

function DicteeRun({ d, onRestart }: { d: Dictee; onRestart: () => void }) {
  const c = useColors();
  const f = useFrColors();
  const { recordDictee } = useFrProgress();
  const { toks, faults } = useMemo(() => tokenize(d), [d]);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const toggle = (i: number) => {
    if (checked) return;
    setSel((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  let found = 0;
  let falsePos = 0;
  toks.forEach((t, i) => {
    if ('sp' in t || !sel.has(i)) return;
    if (t.fix) found++;
    else falsePos++;
  });
  const score = Math.max(0, Math.round(((found - falsePos) / faults) * 100));

  const check = () => {
    setChecked(true);
    recordDictee(d.id, score);
  };

  return (
    <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]}>
      <Text style={[styles.title, { color: c.ink }]}>{d.title}</Text>
      {!checked && (
        <Text style={[styles.hint, { color: c.mute }]}>
          Ce texte contient <Text style={{ fontWeight: '800', color: c.ink }}>{faults} fautes</Text>. Touchez chaque mot
          fautif pour le marquer (touchez-le à nouveau pour l’annuler), puis appuyez sur « Corriger ».
        </Text>
      )}

      <View style={[styles.textBox, { backgroundColor: c.card, borderColor: c.line }]}>
        <Text style={[styles.text, { color: c.ink }]}>
          {toks.map((t, i) => {
            if ('sp' in t) return ' ';
            const marked = sel.has(i);
            let style: object = {};
            let label = t.w;
            let sup: string | null = null;
            if (!checked) {
              if (marked) style = { backgroundColor: f.yellow, color: T.onAccent };
            } else if (t.fix) {
              label = t.fix;
              sup = String(t.n);
              style = marked
                ? { backgroundColor: f.okBg, color: f.ok, fontWeight: '700' }
                : { backgroundColor: f.missBg, color: f.miss, fontWeight: '700' };
            } else if (marked) {
              style = { color: c.mute, textDecorationLine: 'line-through' };
            }
            return (
              <Text key={i} onPress={() => toggle(i)} suppressHighlighting style={style}>
                {label}
                {sup && <Text style={styles.sup}>{` ${sup}`}</Text>}
              </Text>
            );
          })}
        </Text>
      </View>

      {!checked ? (
        <View style={styles.row}>
          <Button label="Corriger" onPress={check} />
          <Text style={{ color: c.mute, fontSize: 14 }}>
            {sel.size} mot{sel.size > 1 ? 's' : ''} marqué{sel.size > 1 ? 's' : ''}
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.legend}>
            <Legend color={f.ok} label="faute trouvée (corrigée)" />
            <Legend color={f.miss} label="faute oubliée (corrigée)" />
            <Legend color={c.mute} label="mot correct marqué à tort" />
          </View>
          <Text style={[styles.score, { color: c.ink }]}>
            {found}
            <Text style={{ fontSize: 30, color: c.mute }}> / {faults}</Text>
          </Text>
          <Text style={[styles.msg, { color: c.ink }]}>
            fautes trouvées
            {falsePos
              ? ` · ${falsePos} mot${falsePos > 1 ? 's' : ''} correct${falsePos > 1 ? 's' : ''} marqué${falsePos > 1 ? 's' : ''} à tort`
              : ''}{' '}
            · score {score} %
          </Text>

          <Text style={[styles.h2, { color: c.ink }]}>Corrigé détaillé</Text>
          {toks.map((t, i) =>
            'w' in t && t.fix ? (
              <View key={i} style={[styles.recap, { backgroundColor: c.card, borderLeftColor: f.ok }]}>
                <Text style={[styles.recapLine, { color: c.ink }]}>
                  {t.n}. <Text style={{ color: f.red, textDecorationLine: 'line-through' }}>{t.w}</Text> →{' '}
                  <Text style={{ color: f.ok, fontWeight: '700' }}>{t.fix}</Text>
                </Text>
                <Text style={[styles.recapText, { color: c.mute }]}>{t.e}</Text>
              </View>
            ) : null,
          )}
          <View style={styles.row}>
            <Button label="Recommencer" onPress={onRestart} />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const c = useColors();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={{ color: c.ink, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 60 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 8 },
  hint: { fontSize: 15, lineHeight: 21, marginBottom: 14 },
  textBox: { borderWidth: 1, borderRadius: 14, padding: 16 },
  text: { fontFamily: SERIF, fontSize: 20, lineHeight: 38 },
  sup: { fontSize: 12, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginTop: 18 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 3 },
  score: { fontSize: 64, fontWeight: '800', lineHeight: 70, marginTop: 12 },
  msg: { fontSize: 16, fontWeight: '700' },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 26, marginBottom: 10 },
  recap: { borderLeftWidth: 4, borderRadius: 12, padding: 14, marginBottom: 10 },
  recapLine: { fontFamily: SERIF, fontSize: 18, lineHeight: 26 },
  recapText: { fontSize: 15, lineHeight: 21, marginTop: 4 },
});
