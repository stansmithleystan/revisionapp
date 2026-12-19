import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { Reaction } from '../anim';
import { modelAnswer } from '../../lib/anglais';
import type { Exercise, ExItem } from '../../lib/anglais';
import { useCourse, useEnColors } from '../../lib/course';
import type { CourseColors as EnColors } from '../../lib/course';
import { useColors } from '../../lib/colors';
import type { Colors } from '../../lib/colors';
import { exScore, useEnProgress } from '../../lib/enProgress';
import { canReview } from '../../lib/corrector';
import { ReviewPanel } from './ReviewPanel';
import type { ExState } from '../../lib/enProgress';

const noAuto = { autoCorrect: false, autoCapitalize: 'none', spellCheck: false } as const;

/** Les exercices d'une semaine, à remplir directement, avec correction automatique. */
export function EnExercises({ n }: { n: number }) {
  const c = useColors();
  const { state } = useEnProgress();
  const C = useCourse();
  const X = C.exercisesOf(n);
  const sc = exScore(state, n, C);
  return (
    <View>
      <Text style={[styles.intro, { color: c.mute }]}>
        Tape tes réponses directement ici, puis touche « Vérifier ». Tes réponses sont enregistrées.
        {C.letters
          ? ` Pas de clavier ${C.lang} ? Touche les lettres au-dessus des cases, ou tape la lettre simple (b pour ɓ, n pour ñ…) : la correction l’accepte.`
          : ''}
        {sc.need ? ` Exercices vérifiés : ${sc.done} / ${sc.need}.` : ''}
      </Text>
      {X.map((e, ei) => (
        <Ex key={ei} n={n} ei={ei} e={e} st={state.ex[n]?.[ei]} />
      ))}
    </View>
  );
}

function Ex({ n, ei, e, st }: { n: number; ei: number; e: Exercise; st?: ExState }) {
  const c = useColors();
  const en = useEnColors();
  const { setExValue, checkEx, resetEx, selfOk } = useEnProgress();
  // Champs dans l'ordre d'affichage, pour passer au suivant avec la touche « Suivant ».
  const refs = useRef<(TextInputInstance | null)[]>([]);
  // Dernière case touchée et position du curseur, pour y insérer les lettres spéciales (pulaar).
  const focused = useRef<{ k: number; ii: number; bi: number; start: number; end: number } | null>(null);
  const C = useCourse();
  const { letters } = C;
  // Textes libres relus par l'assistant (index des questions).
  const [reviewed, setReviewed] = useState<Record<number, boolean>>({});
  let fieldNo = 0;

  const insert = (ch: string) => {
    const f = focused.current;
    if (!f) return;
    const cur = st?.v[f.ii]?.[f.bi] ?? '';
    const start = Math.min(f.start, cur.length);
    const end = Math.min(Math.max(f.end, start), cur.length);
    setExValue(n, ei, f.ii, f.bi, cur.slice(0, start) + ch + cur.slice(end));
    focused.current = { ...f, start: start + ch.length, end: start + ch.length };
    const input = refs.current[f.k];
    input?.focus();
    setTimeout(() => input?.setSelection(start + ch.length, start + ch.length), 0);
  };
  const done = !!st?.done;
  const ok = done ? (st?.r ?? []).filter(Boolean).length : 0;

  const field = (ii: number, bi: number, style: object, extra: object = {}) => {
    const k = fieldNo++;
    const res = done && !e.free ? st?.r[ii] : undefined;
    return (
      <TextInput
        key={`${ii}-${bi}`}
        ref={(r) => {
          refs.current[k] = r;
        }}
        value={st?.v[ii]?.[bi] ?? ''}
        onChangeText={(t) => setExValue(n, ei, ii, bi, t)}
        onFocus={() => {
          const len = (st?.v[ii]?.[bi] ?? '').length;
          if (focused.current?.k !== k) focused.current = { k, ii, bi, start: len, end: len };
        }}
        onSelectionChange={(ev) => {
          const { start, end } = ev.nativeEvent.selection;
          if (focused.current?.k === k) focused.current = { ...focused.current, start, end };
          else focused.current = { k, ii, bi, start, end };
        }}
        returnKeyType={e.free ? 'default' : 'next'}
        submitBehavior={e.free ? 'newline' : 'submit'}
        onSubmitEditing={() => {
          if (e.free) return;
          const next = refs.current[k + 1];
          if (next) next.focus();
          else checkEx(n, ei);
        }}
        placeholderTextColor={c.mute}
        style={[
          style,
          { color: c.ink, backgroundColor: c.bg, borderColor: res == null ? c.line : res ? en.ok : en.red },
        ]}
        {...noAuto}
        {...extra}
      />
    );
  };

  return (
    <View style={[styles.ex, { backgroundColor: en.soft }]}>
      <Text style={[styles.exTitle, { color: en.red }]}>Exercice {ei + 1}</Text>
      <Text style={[styles.exInstr, { color: c.ink }]}>
        {canReview(C)
          ? e.t.replace(
              /Pas de correction automatique : relis-toi ou fais-toi corriger\./,
              'Touche « Relire avec l’assistant » pour vérifier les mots, puis fais-toi corriger si tu peux.',
            )
          : e.t}
      </Text>
      {letters && (
        <View style={styles.letters} accessibilityLabel="Lettres spéciales">
          {letters.map((ch) => (
            <Pressable
              key={ch}
              onPress={() => insert(ch)}
              accessibilityRole="button"
              accessibilityLabel={`Insérer ${ch}`}
              style={({ pressed }) => [
                styles.letter,
                { backgroundColor: pressed ? c.line : c.bg, borderColor: c.line },
              ]}
            >
              <Text style={[styles.letterText, { color: c.ink }]}>{ch}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {e.order && (
        <View style={[styles.order, { backgroundColor: c.bg }]}>
          {e.order.map((l, k) => (
            <Text key={k} style={[styles.orderLine, { color: c.ink }]}>
              {l}
            </Text>
          ))}
        </View>
      )}
      {e.items.map((it, ii) => (
        <Reaction
          key={ii}
          state={done && !e.free ? (st?.r[ii] ? 'ok' : 'ko') : undefined}
          style={[styles.item, ii > 0 && { borderTopWidth: 1, borderTopColor: c.line }]}
        >
          <Text style={[styles.num, { color: c.mute }]}>{ii + 1}.</Text>
          <View style={{ flex: 1 }}>
            {it.k === 'f' ? (
              <Blanks it={it} c={c} render={(bi) => field(ii, bi, styles.blank)} />
            ) : it.k === 'free' ? (
              <>
                <Text style={[styles.b, { color: c.ink }]}>{it.p}</Text>
                {field(ii, 0, styles.area, { multiline: true, textAlignVertical: 'top', autoCapitalize: 'sentences' })}
                {canReview(C) && (st?.v[ii]?.[0] ?? '').trim() !== '' && (
                  <Pressable
                    onPress={() => setReviewed((r) => ({ ...r, [ii]: !r[ii] }))}
                    accessibilityRole="button"
                    style={[styles.btn, { backgroundColor: en.blue, alignSelf: 'flex-start', marginTop: 8 }]}
                  >
                    <Text style={[styles.btnText, { color: c.bg }]}>
                      {reviewed[ii] ? 'Masquer la relecture' : 'Relire avec l’assistant'}
                    </Text>
                  </Pressable>
                )}
                {reviewed[ii] && (
                  <ReviewPanel
                    text={st?.v[ii]?.[0] ?? ''}
                    week={n}
                    instruction={e.t}
                    onChange={(t) => setExValue(n, ei, ii, 0, t)}
                  />
                )}
              </>
            ) : (
              <>
                <Text style={[styles.prompt, { color: c.ink }]}>{it.p}</Text>
                {field(ii, 0, styles.full, { accessibilityLabel: 'Ta réponse' })}
              </>
            )}
            {done && !e.free && <Feedback it={it} ii={ii} st={st!} en={en} onSelfOk={() => selfOk(n, ei, ii)} />}
          </View>
        </Reaction>
      ))}
      {!e.free && (
        <View style={styles.bar}>
          <Pressable
            onPress={() => checkEx(n, ei)}
            style={[styles.btn, { backgroundColor: en.blue }]}
            accessibilityRole="button"
          >
            <Text style={[styles.btnText, { color: c.bg }]}>Vérifier</Text>
          </Pressable>
          <Pressable
            onPress={() => resetEx(n, ei)}
            style={[styles.btn, { backgroundColor: c.bg, borderWidth: 2, borderColor: c.line }]}
            accessibilityRole="button"
          >
            <Text style={[styles.btnText, { color: c.ink }]}>Recommencer</Text>
          </Pressable>
          {done && (
            <Text style={[styles.score, { color: c.ink }]}>
              {ok} / {e.items.length}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

/** Phrase à trous : le texte est coupé en mots pour pouvoir passer à la ligne autour des cases. */
function Blanks({ it, c, render }: { it: ExItem; c: Colors; render: (bi: number) => React.ReactNode }) {
  const parts = it.p.split('___');
  const out: React.ReactNode[] = [];
  parts.forEach((p, bi) => {
    p.split(/\s+/)
      .filter(Boolean)
      .forEach((w, k) =>
        out.push(
          <Text key={`w${bi}-${k}`} style={[styles.word, { color: c.ink }]}>
            {w}
          </Text>,
        ),
      );
    if (bi < parts.length - 1) out.push(render(bi));
  });
  return <View style={styles.flow}>{out}</View>;
}

function Feedback({
  it,
  ii,
  st,
  en,
  onSelfOk,
}: {
  it: ExItem;
  ii: number;
  st: ExState;
  en: EnColors;
  onSelfOk: () => void;
}) {
  const { nz, nzAccents } = useCourse();
  const good = st.r[ii];
  const v = st.v[ii] ?? [];
  if (good) {
    const a = it.a ?? [''];
    // Espagnol : la correction tolère un accent oublié, mais on le signale.
    const accentMissed =
      !!nzAccents &&
      !st.s[ii] &&
      it.k !== 'o' &&
      !(it.k === 'f'
        ? a.every((al, bi) => al.split('|').some((x) => nzAccents(x) === nzAccents(v[bi])))
        : a.some((x) => nzAccents(x) === nzAccents(v[0])));
    const differs = it.k === 's' && nz(v[0]) !== nz(a[0]) && !st.s[ii];
    return (
      <Text style={[styles.fb, { color: en.ok }]}>
        {accentMissed
          ? `Correct, mais attention aux accents : ${modelAnswer(it)}`
          : differs
            ? `Correct. Formulation du corrigé : ${a[0]}`
            : 'Correct'}
      </Text>
    );
  }
  return (
    <View style={styles.fbRow}>
      <Text style={[styles.fb, { color: en.red, flexShrink: 1 }]}>Réponse : {modelAnswer(it)}</Text>
      {it.k === 's' && (v[0] || '').trim() ? (
        <Pressable
          onPress={onSelfOk}
          style={[styles.self, { borderColor: en.red }]}
          accessibilityRole="button"
          accessibilityHint="Ta formulation est différente mais correcte"
        >
          <Text style={{ fontSize: 13, fontWeight: '700', color: en.red }}>J’avais juste</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, lineHeight: 21, marginBottom: 6 },
  ex: { borderRadius: 18, padding: 16, marginVertical: 10 },
  exTitle: { fontSize: 20, fontFamily: 'Georgia' },
  exInstr: { fontWeight: '600', fontSize: 15.5, lineHeight: 22, marginTop: 4, marginBottom: 8 },
  letters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  letter: {
    minWidth: 48,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  letterText: { fontSize: 20, fontWeight: '700' },
  order: { borderRadius: 12, padding: 12, marginBottom: 8, gap: 4 },
  orderLine: { fontStyle: 'italic', fontSize: 15, lineHeight: 21 },
  item: { flexDirection: 'row', gap: 8, paddingVertical: 10 },
  num: { width: 22, fontSize: 15, lineHeight: 36, fontWeight: '700' },
  flow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  word: { fontSize: 16, lineHeight: 36, marginRight: 5 },
  blank: {
    minWidth: 110,
    height: 38,
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 8,
    fontSize: 16,
    marginRight: 5,
    marginVertical: 2,
  },
  prompt: { fontStyle: 'italic', fontSize: 16, lineHeight: 22, marginTop: 6 },
  b: { fontWeight: '700', fontSize: 16, marginTop: 6 },
  full: { borderWidth: 2, borderRadius: 10, minHeight: 46, paddingHorizontal: 12, fontSize: 16, marginTop: 6 },
  area: { borderWidth: 2, borderRadius: 10, minHeight: 120, padding: 12, fontSize: 16, marginTop: 8 },
  fb: { fontSize: 14, fontWeight: '600', marginTop: 6 },
  fbRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  self: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, marginTop: 6 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 12 },
  btn: { borderRadius: 12, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' },
  btnText: { fontWeight: '700', fontSize: 15 },
  score: { fontWeight: '800', fontSize: 18 },
});
