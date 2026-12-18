import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FadeIn, Reaction } from './anim';
import type { ScrollViewInstance } from 'react-native';
import { useColors } from '../lib/colors';
import { SET_PASS, useFrColors } from '../lib/francais';
import type { FrQuestion } from '../lib/francais';
import { useFrProgress } from '../lib/frProgress';
import { Button, ProgressBar } from './ui';
import { column } from '../lib/screen';

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

type Props = {
  title: string;
  questions: FrQuestion[];
  /** Série d'origine, pour enregistrer le meilleur score (absent pour le test mélangé et les erreurs). */
  setId?: string;
  /** Leçon liée, pour le bouton « Revoir la leçon » du résultat. */
  lesson?: number;
  /** Nouvelle liste de questions pour « Recommencer » (nouveau tirage du test mélangé). */
  redraw?: () => FrQuestion[];
};

export function FrQuiz(props: Props) {
  const [run, setRun] = useState(() => ({ id: 0, title: props.title, questions: props.questions, sub: false }));
  return (
    <QuizRun
      key={run.id}
      {...props}
      title={run.title}
      questions={run.questions}
      sub={run.sub}
      onRestart={(questions, title, sub) => setRun((r) => ({ id: r.id + 1, questions, title, sub }))}
    />
  );
}

function QuizRun({
  title,
  questions,
  setId,
  lesson,
  redraw,
  sub,
  onRestart,
}: Props & { sub: boolean; onRestart: (qs: FrQuestion[], title: string, sub: boolean) => void }) {
  const c = useColors();
  const f = useFrColors();
  const router = useRouter();
  const { recordAnswer, recordBest } = useFrProgress();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [good, setGood] = useState(0);
  const [errs, setErrs] = useState<{ q: FrQuestion; j: number }[]>([]);
  const [done, setDone] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const openLesson = (id: number) => router.navigate({ pathname: '/francais/lecon/[id]', params: { id } });

  if (done) {
    const n = questions.length;
    const p = Math.round((good / n) * 100);
    const msg =
      p === 100
        ? 'Parfait, aucune faute !'
        : p >= SET_PASS
          ? 'Très bien, la règle est acquise.'
          : p >= 50
            ? 'C’est en bonne voie : relisez la leçon et refaites vos erreurs.'
            : 'Relisez la leçon avant de recommencer.';
    return (
      <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]}>
        <FadeIn duration={420}>
          <Text style={[styles.qtitle, { color: c.ink }]}>{title}</Text>
          <Text style={[styles.score, { color: c.ink }]}>
            {good}
            <Text style={{ fontSize: 30, color: c.mute }}> / {n}</Text>
          </Text>
          <Text style={[styles.msg, { color: c.ink }]}>
            {p} % · {msg}
          </Text>
          <View style={styles.btns}>
            <Button label="Recommencer" onPress={() => onRestart(redraw ? redraw() : questions, title, sub)} />
            {errs.length > 0 && (
              <Button
                label={`Refaire mes ${errs.length} erreur${errs.length > 1 ? 's' : ''}`}
                onPress={() =>
                  onRestart(
                    errs.map((e) => e.q),
                    `${title.replace(/ : mes erreurs$/, '')} : mes erreurs`,
                    true,
                  )
                }
                style={{ backgroundColor: f.red, borderColor: f.red }}
              />
            )}
            {lesson != null && <Button ghost label="Revoir la leçon" onPress={() => openLesson(lesson)} />}
          </View>
          {errs.length > 0 && (
            <>
              <Text style={[styles.h2, { color: c.ink }]}>Corrigé de vos erreurs</Text>
              {errs.map(({ q, j }, k) => {
                const [before, after] = splitBlank(q.t);
                return (
                  <View key={k} style={[styles.recap, { backgroundColor: c.card, borderLeftColor: f.red }]}>
                    <Text style={[styles.recapSentence, { color: c.ink }]}>
                      {before}
                      <Text style={{ color: f.ok, fontWeight: '700' }}>{q.o[q.a]}</Text>
                      {after}
                    </Text>
                    <Text style={[styles.recapText, { color: c.mute }]}>
                      Vous aviez répondu « {q.o[j]} ». {q.e}
                    </Text>
                  </View>
                );
              })}
            </>
          )}
        </FadeIn>
      </ScrollView>
    );
  }

  const q = questions[i];
  const answered = picked != null;
  const ok = picked === q.a;
  const last = i === questions.length - 1;
  const [before, after] = splitBlank(q.t);

  const answer = (j: number) => {
    if (answered) return;
    setPicked(j);
    const right = j === q.a;
    recordAnswer(q.k, right);
    if (right) setGood((g) => g + 1);
    else setErrs((e) => [...e, { q, j }]);
  };
  const next = () => {
    if (!last) {
      setI(i + 1);
      setPicked(null);
      top();
      return;
    }
    if (setId && !sub) recordBest(setId, Math.round((good / questions.length) * 100));
    setDone(true);
    top();
  };

  return (
    <ScrollView ref={scroll} contentContainerStyle={[styles.pad, column]}>
      <FadeIn key={i} duration={420} axis="y" tilt={-70}>
        <View style={styles.qhead}>
          <Text style={[styles.qtitle, { color: c.ink, flex: 1 }]}>{title}</Text>
          <Text style={[styles.hint, { color: c.mute }]}>
            {i + 1} / {questions.length} · {good} juste{good > 1 ? 's' : ''}
          </Text>
        </View>
        <View style={{ marginBottom: 22 }}>
          <ProgressBar pct={(i / questions.length) * 100} color={f.navy} />
        </View>

        <Text style={[styles.sentence, { color: c.ink }]}>
          {before}
          <Text style={[styles.blank, { color: answered ? (ok ? f.ok : f.red) : f.heading }]}>
            {answered ? ` ${q.o[q.a]} ` : '  ?  '}
          </Text>
          {after}
        </Text>

        <View style={styles.opts}>
          {q.o.map((o, j) => {
            const isRight = answered && j === q.a;
            const isWrong = answered && j === picked && !ok;
            return (
              <Reaction key={j} state={isRight ? 'ok' : isWrong ? 'ko' : undefined}>
                <Pressable
                  disabled={answered}
                  onPress={() => answer(j)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.opt,
                    {
                      backgroundColor: isRight ? f.okBg : isWrong ? f.redBg : c.card,
                      borderColor: isRight ? f.ok : isWrong ? f.red : pressed ? f.heading : c.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optText,
                      { color: isRight ? f.ok : isWrong ? f.red : c.ink },
                      isWrong && { textDecorationLine: 'line-through' },
                    ]}
                  >
                    {o}
                  </Text>
                </Pressable>
              </Reaction>
            );
          })}
        </View>

        {answered && (
          <>
            <View style={[styles.fb, { backgroundColor: ok ? f.okBg : f.redBg }]}>
              <Text style={[styles.fbTitle, { color: ok ? f.ok : f.red }]}>
                {ok ? 'Juste !' : `Pas tout à fait : la bonne réponse est « ${q.o[q.a]} ».`}
              </Text>
              <Text style={[styles.fbText, { color: c.ink }]}>{q.e}</Text>
            </View>
            <View style={styles.btns}>
              <Button label={last ? 'Voir mon résultat' : 'Question suivante →'} onPress={next} />
              {!ok && <Button ghost label="Revoir la leçon" onPress={() => openLesson(q.lesson)} />}
            </View>
          </>
        )}
      </FadeIn>
    </ScrollView>
  );
}

/** Coupe la phrase autour du trou « ___ ». */
function splitBlank(t: string): [string, string] {
  const k = t.indexOf('___');
  return k < 0 ? [t + ' ', ''] : [t.slice(0, k), t.slice(k + 3)];
}

const styles = StyleSheet.create({
  pad: { padding: 18, paddingBottom: 60 },
  qhead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  qtitle: { fontSize: 19, lineHeight: 24, fontWeight: '800', marginBottom: 10 },
  hint: { fontSize: 14, marginTop: 3 },
  sentence: { fontFamily: SERIF, fontSize: 23, lineHeight: 34, marginBottom: 22 },
  blank: { fontWeight: '700', textDecorationLine: 'underline' },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 56,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  optText: { fontSize: 19, fontWeight: '700', textAlign: 'center' },
  fb: { marginTop: 18, padding: 14, borderRadius: 12 },
  fbTitle: { fontWeight: '800', fontSize: 16, marginBottom: 4 },
  fbText: { fontSize: 15.5, lineHeight: 22 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  score: { fontSize: 64, fontWeight: '800', lineHeight: 70, marginTop: 6 },
  msg: { fontSize: 18, fontWeight: '700', marginTop: 6 },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 28, marginBottom: 10 },
  recap: { borderLeftWidth: 4, borderRadius: 12, padding: 14, marginBottom: 10 },
  recapSentence: { fontFamily: SERIF, fontSize: 18, lineHeight: 26 },
  recapText: { fontSize: 15, lineHeight: 21, marginTop: 4 },
});
