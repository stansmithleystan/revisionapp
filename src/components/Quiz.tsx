import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FadeIn, Reaction } from './anim';
import type { ScrollViewInstance } from 'react-native';
import { colorOf, getTheme, order, palette, shuffle } from '../lib/content';
import type { Question } from '../lib/content';
import { useColors } from '../lib/colors';
import { useProgress } from '../lib/progress';
import { Button, ProgressBar } from './ui';
import { T } from '../lib/theme';
import { column } from '../lib/screen';

type Props = {
  questions: Question[];
  /** true : correction après chaque question ; false : correction à la fin (examen). */
  feedback: boolean;
  /** Thème du QCM, pour enregistrer le meilleur score. */
  n?: number;
  /** Mélanger l'ordre des questions à chaque nouvelle tentative. */
  reshuffle?: boolean;
};

const LETTERS = 'ABCD';
const makeItems = (qs: Question[]) => qs.map((q) => ({ q, perm: shuffle(q.o.map((_, k) => k)) }));

export function Quiz(props: Props) {
  const [run, setRun] = useState(() => ({ id: 0, questions: props.questions, feedback: props.feedback }));
  return (
    <QuizRun
      key={run.id}
      {...props}
      questions={run.questions}
      feedback={run.feedback}
      onRestart={(qs, fb) => setRun((r) => ({ id: r.id + 1, questions: qs, feedback: fb }))}
    />
  );
}

function QuizRun({
  questions,
  feedback,
  n,
  reshuffle,
  onRestart,
}: Props & { onRestart: (qs: Question[], fb: boolean) => void }) {
  const c = useColors();
  const router = useRouter();
  const { recordAnswer, recordBest } = useProgress();
  const items = useMemo(() => makeItems(questions), [questions]);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<(number | undefined)[]>([]);
  const [finished, setFinished] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const accent = n ? colorOf(n) : palette.blue;

  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });

  if (!items.length) {
    return (
      <View style={styles.pad}>
        <Text style={{ color: c.ink }}>Aucune question.</Text>
      </View>
    );
  }

  if (finished) {
    const good = items.filter((it, k) => ans[k] === it.q.a).length;
    const pct = Math.round((good / items.length) * 100);
    const by: Record<number, [number, number]> = {};
    items.forEach((it, k) => {
      const t = (by[it.q.n] ??= [0, 0]);
      t[1]++;
      if (ans[k] === it.q.a) t[0]++;
    });
    const misses = items.map((it, k) => ({ it, k })).filter((x) => ans[x.k] !== x.it.q.a);
    let ga = 0,
      ta = 0;
    [2, 3, 4].forEach((t) => {
      if (by[t]) {
        ga += by[t][0];
        ta += by[t][1];
      }
    });
    const verdict =
      pct >= 85
        ? 'Au-dessus de 85 % : tu as de la marge par rapport au seuil de 80 %.'
        : pct >= 80
          ? 'Tu passes le seuil de 80 %, mais vise 85 % pour avoir de la marge.'
          : 'Sous le seuil de 80 % : relis les parties liées à tes erreurs ci-dessous.';
    const themesSeen = order.filter((t) => by[t]);

    return (
      <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]}>
        <FadeIn duration={420}>
          <Text style={[styles.meta, { color: c.mute }]}>Résultat</Text>
          <Text style={[styles.score, { color: pct >= 80 ? palette.green : palette.red }]}>{pct} %</Text>
          <Text style={[styles.body, { color: c.ink }]}>
            {good} bonnes réponses sur {items.length}. {verdict}
          </Text>
          {ta > 0 && (
            <Text style={[styles.body, styles.bold, { color: c.ink }]}>
              Thèmes 100 % catégorie A (2, 3, 4) : {Math.round((ga / ta) * 100)} %
            </Text>
          )}
          {themesSeen.length > 1 && (
            <View style={styles.rows}>
              {themesSeen.map((t) => {
                const p = Math.round((by[t][0] / by[t][1]) * 100);
                return (
                  <View key={t} style={styles.row}>
                    <View style={styles.rowHead}>
                      <Text style={[styles.rowLabel, { color: c.ink }]}>
                        Thème {t} · {getTheme(t)!.title}
                      </Text>
                      <Text style={[styles.bold, { color: c.ink }]}>{p} %</Text>
                    </View>
                    <ProgressBar pct={p} color={colorOf(t)} />
                  </View>
                );
              })}
            </View>
          )}
          <View style={styles.actions}>
            {misses.length > 0 && (
              <Button
                label="Refaire mes erreurs"
                onPress={() =>
                  onRestart(
                    misses.map((m) => m.it.q),
                    true,
                  )
                }
              />
            )}
            <Button
              ghost
              label="Recommencer"
              onPress={() => onRestart(reshuffle ? shuffle(questions) : questions, feedback)}
            />
            {n != null && <Button ghost label="Revoir le cours" onPress={() => router.navigate(`/theme/${n}`)} />}
          </View>
          {misses.length > 0 && (
            <>
              <Text style={[styles.h2, { color: c.ink }]}>Tes erreurs, avec la correction</Text>
              {misses.map(({ it, k }) => (
                <View key={k} style={[styles.miss, { borderColor: c.line }]}>
                  <Text style={[styles.body, styles.bold, { color: c.ink }]}>{it.q.q}</Text>
                  <Text style={[styles.body, { color: palette.red }]}>
                    Ta réponse : {ans[k] != null ? it.q.o[ans[k]!] : 'aucune'}
                  </Text>
                  <Text style={[styles.body, { color: palette.green }]}>Bonne réponse : {it.q.o[it.q.a]}</Text>
                  <Text style={[styles.body, { color: c.ink }]}>{it.q.e}</Text>
                  <Text style={styles.link} onPress={() => router.navigate(`/theme/${it.q.n}`)}>
                    Relire le thème {it.q.n}
                  </Text>
                </View>
              ))}
            </>
          )}
        </FadeIn>
      </ScrollView>
    );
  }

  const it = items[i];
  const q = it.q;
  const chosen = ans[i];
  const done = chosen != null;
  const locked = feedback && done;
  const last = i === items.length - 1;

  const pick = (k: number) => {
    if (locked) return;
    const next = ans.slice();
    next[i] = k;
    setAns(next);
    recordAnswer(q.id, k === q.a);
  };
  const goNext = () => {
    if (!last) {
      setI(i + 1);
      top();
      return;
    }
    if (n != null) {
      const good = items.filter((x, k) => ans[k] === x.q.a).length;
      recordBest(n, Math.round((good / items.length) * 100));
    }
    setFinished(true);
    top();
  };

  return (
    <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]}>
      <FadeIn key={i} duration={420} axis="y" tilt={-70}>
        <View style={styles.qhead}>
          <Text style={[styles.meta, { color: c.mute }]}>
            Question {i + 1} sur {items.length}
          </Text>
          {n == null && (
            <Text style={[styles.meta, { color: c.mute, flexShrink: 1, textAlign: 'right' }]} numberOfLines={1}>
              Thème {q.n} · {getTheme(q.n)!.title}
            </Text>
          )}
        </View>
        <View style={{ marginTop: 8, marginBottom: 22 }}>
          <ProgressBar pct={(i / items.length) * 100} color={accent} />
        </View>
        {q.bonus && <Text style={styles.bonus}>Question bonus : chiffre clé</Text>}
        <Text style={[styles.question, { color: c.ink }]}>{q.q}</Text>
        <View style={styles.opts}>
          {it.perm.map((k, j) => {
            let border = c.line;
            let bg = c.card;
            if (done) {
              if (feedback) {
                if (k === q.a) {
                  border = palette.green;
                  bg = palette.green + '29';
                } else if (chosen === k) {
                  border = palette.red;
                  bg = palette.red + '24';
                }
              } else if (chosen === k) border = palette.blue;
            }
            const react = done && feedback ? (k === q.a ? 'ok' : chosen === k ? 'ko' : undefined) : undefined;
            return (
              <Reaction key={k} state={react}>
                <Pressable
                  disabled={locked}
                  onPress={() => pick(k)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen === k }}
                  style={({ pressed }) => [
                    styles.opt,
                    { borderColor: pressed && !locked ? c.ink : border, backgroundColor: bg },
                  ]}
                >
                  <View style={[styles.letter, { backgroundColor: c.bg }]}>
                    <Text style={[styles.bold, { color: c.ink, fontSize: 14 }]}>{LETTERS[j]}</Text>
                  </View>
                  <Text style={[styles.optText, { color: c.ink }]}>{q.o[k]}</Text>
                </Pressable>
              </Reaction>
            );
          })}
        </View>
        {locked && (
          <View
            style={[
              styles.fb,
              { backgroundColor: c.card, borderLeftColor: chosen === q.a ? palette.green : palette.red },
            ]}
          >
            <Text style={[styles.body, styles.bold, { color: c.ink }]}>
              {chosen === q.a ? 'Bonne réponse.' : `Pas tout à fait. La bonne réponse : ${q.o[q.a]}`}
            </Text>
            <Text style={[styles.body, { color: c.ink, marginBottom: 0 }]}>{q.e}</Text>
          </View>
        )}
        <View style={[styles.actions, { justifyContent: 'flex-end' }]}>
          {!feedback && i > 0 && <Button ghost label="Précédente" onPress={() => (setI(i - 1), top())} />}
          {(done || !feedback) && (
            <Button label={last ? 'Voir le résultat' : 'Question suivante'} disabled={!done} onPress={goNext} />
          )}
        </View>
      </FadeIn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, paddingBottom: 60 },
  qhead: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  meta: { fontSize: 14, fontWeight: '600' },
  question: { fontSize: 21, lineHeight: 28, fontWeight: '700', marginBottom: 18 },
  bonus: {
    alignSelf: 'flex-start',
    fontSize: 12.5,
    fontWeight: '700',
    backgroundColor: palette.amber,
    color: T.onAccent,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginBottom: 10,
  },
  opts: { gap: 10 },
  opt: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
  },
  letter: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  optText: { flex: 1, fontSize: 16.5, lineHeight: 23 },
  fb: { marginTop: 16, padding: 14, borderRadius: 12, borderLeftWidth: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  score: { fontSize: 64, fontWeight: '800', lineHeight: 70 },
  body: { fontSize: 16, lineHeight: 24, marginBottom: 6 },
  bold: { fontWeight: '700' },
  rows: { gap: 12, marginVertical: 18 },
  row: { gap: 6 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowLabel: { flex: 1, fontSize: 15 },
  h2: { fontSize: 23, fontWeight: '800', marginTop: 28, marginBottom: 6 },
  miss: { borderTopWidth: 1, paddingVertical: 12 },
  link: { color: palette.blue, fontSize: 16, textDecorationLine: 'underline' },
});
