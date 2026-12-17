import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FadeIn, Reaction } from './anim';
import { useColors } from '../lib/colors';
import type { Colors } from '../lib/colors';
import { cardState, chapters, isUnlocked, shuffle, useVeColors, yearOptions } from '../lib/ve';
import type { Card, Chapter, Ev, VeColors } from '../lib/ve';
import { useVeProgress } from '../lib/veProgress';
import { Button } from './ui';

// ---------- Éléments communs ----------
function Prog({ left, right, c }: { left: string; right: string; c: Colors }) {
  return (
    <View style={styles.prog}>
      <Text style={[styles.progText, { color: c.mute }]}>{left}</Text>
      <Text style={[styles.progText, { color: c.mute }]}>{right}</Text>
    </View>
  );
}

function EndPanel({
  score,
  title,
  note,
  noteOk,
  action,
  onAction,
}: {
  score: string;
  title: string;
  note?: string;
  noteOk?: boolean;
  action: string;
  onAction: () => void;
}) {
  const c = useColors();
  const v = useVeColors();
  return (
    <View style={[styles.panel, { backgroundColor: v.soft, borderColor: c.line }]}>
      <Text style={[styles.score, { color: v.blue }]}>{score}</Text>
      <Text style={[styles.panelTitle, { color: c.ink }]}>{title}</Text>
      {note ? (
        <Text style={{ color: noteOk ? v.ok : c.mute, fontWeight: noteOk ? '700' : '400', fontSize: 15 }}>{note}</Text>
      ) : null}
      <Button label={action} onPress={onAction} style={{ backgroundColor: v.blue, borderColor: v.blue }} />
    </View>
  );
}

/** Bouton d'option : neutre, juste (vert) ou faux (rouge). */
function Opt({
  label,
  state,
  onPress,
  disabled,
  big,
  c,
  v,
}: {
  label: string;
  state?: 'ok' | 'ko' | 'sel' | 'gone';
  onPress: () => void;
  disabled?: boolean;
  big?: boolean;
  c: Colors;
  v: VeColors;
}) {
  const bg = state === 'ok' ? v.okBg : state === 'ko' ? v.koBg : state === 'sel' ? v.soft : c.bg;
  const border = state === 'ok' ? v.ok : state === 'ko' ? v.red : state === 'sel' ? v.blue : c.line;
  return (
    <Reaction state={state}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.opt,
          {
            backgroundColor: bg,
            borderColor: pressed && !disabled ? v.blue : border,
            opacity: state === 'gone' ? 0.35 : 1,
          },
          big && { alignItems: 'center' },
        ]}
      >
        <Text style={[styles.optText, { color: c.ink }, big && { fontSize: 20, fontWeight: '800' }]}>{label}</Text>
      </Pressable>
    </Reaction>
  );
}

// ---------- Cartes mémoire ----------
export function Flash({
  list,
  onRestart,
  finishLabel = 'Recommencer',
}: {
  list: Card[];
  onRestart: () => void;
  finishLabel?: string;
}) {
  const c = useColors();
  const v = useVeColors();
  const { state, markCard } = useVeProgress();
  const [queue, setQueue] = useState(list);
  const [shown, setShown] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [done, setDone] = useState(0);
  const [ok, setOk] = useState(0);

  if (!queue.length) {
    return (
      <EndPanel
        score={`${ok}/${done}`}
        title="Session terminée"
        note="Les cartes ratées reviendront demain, les cartes sues plus tard."
        action={finishLabel}
        onAction={onRestart}
      />
    );
  }
  const card = queue[0];
  const first = !seen.has(card.id);
  const answer = (knew: boolean) => {
    if (first) {
      markCard(card.id, knew);
      setDone((n) => n + 1);
      if (knew) setOk((n) => n + 1);
    }
    setSeen((s) => new Set(s).add(card.id));
    // Une carte ratée repasse en fin de paquet.
    setQueue((q) => (knew ? q.slice(1) : [...q.slice(1), q[0]]));
    setShown(false);
  };

  return (
    <View>
      <Prog
        left={`${queue.length} restante${queue.length > 1 ? 's' : ''}`}
        right={`Boîte ${cardState(state, card.id).b}/5`}
        c={c}
      />
      <View style={[styles.card, { backgroundColor: v.soft, borderColor: c.line }]}>
        <Text style={[styles.tag, { color: v.blue }]}>
          {card.ch.t} · {card.ch.n}
        </Text>
        <Text style={[styles.cardQ, { color: c.ink }]}>{card.q}</Text>
        {!shown ? (
          <Button
            label="Voir la réponse"
            onPress={() => setShown(true)}
            style={{ backgroundColor: v.blue, borderColor: v.blue }}
          />
        ) : (
          <>
            <FadeIn from={10} duration={300}>
              <Text style={[styles.cardA, { color: v.ok }]}>{card.a}</Text>
            </FadeIn>
            <FadeIn delay={120} from={10} duration={300}>
              <View style={styles.row2}>
                <Pressable
                  onPress={() => answer(false)}
                  style={[styles.half, { backgroundColor: v.koBg, borderColor: v.red }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.halfText, { color: v.red }]}>À revoir</Text>
                </Pressable>
                <Pressable
                  onPress={() => answer(true)}
                  style={[styles.half, { backgroundColor: v.okBg, borderColor: v.ok }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.halfText, { color: v.ok }]}>Je savais</Text>
                </Pressable>
              </View>
            </FadeIn>
          </>
        )}
      </View>
    </View>
  );
}

// ---------- Quiz ----------
export function VeQuiz({
  list,
  chapterIndex,
  showChapter,
  onRestart,
}: {
  list: Card[];
  /** Index du chapitre, pour enregistrer le meilleur score et débloquer le suivant. */
  chapterIndex?: number;
  showChapter?: boolean;
  onRestart: () => void;
}) {
  const c = useColors();
  const v = useVeColors();
  const { state, addXp, recordBest } = useVeProgress();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [end, setEnd] = useState<{ pct: number; msg: string } | null>(null);
  const opts = useMemo(() => (list[i] ? shuffle([list[i].a, ...list[i].w]) : []), [list, i]);

  if (end) {
    const ch = chapterIndex != null ? chapters[chapterIndex] : null;
    return (
      <EndPanel
        score={`${end.pct} %`}
        title={`${score} bonne${score > 1 ? 's' : ''} réponse${score > 1 ? 's' : ''} sur ${list.length}`}
        note={end.msg || (ch && end.pct < 70 ? 'Il faut 70 % pour débloquer le chapitre suivant.' : undefined)}
        noteOk={!!end.msg}
        action="Rejouer"
        onAction={onRestart}
      />
    );
  }

  const q = list[i];
  const answered = picked != null;
  const next = () => {
    if (i + 1 < list.length) {
      setI(i + 1);
      setPicked(null);
      return;
    }
    const pct = Math.round((score / list.length) * 100);
    let msg = '';
    if (chapterIndex != null) {
      const ch = chapters[chapterIndex];
      const nextIdx = chapterIndex + 1;
      const wasOpen = nextIdx < chapters.length && isUnlocked(state, nextIdx);
      const after = { ...state, best: { ...state.best, [ch.id]: Math.max(state.best[ch.id] ?? 0, pct) } };
      recordBest(ch.id, pct);
      if (nextIdx < chapters.length && !wasOpen && isUnlocked(after, nextIdx)) {
        msg = `Chapitre suivant débloqué : ${chapters[nextIdx].n} !`;
      }
    }
    addXp(score * 5);
    setEnd({ pct, msg });
  };

  return (
    <FadeIn key={i} duration={420} axis="y" tilt={-70}>
      <Prog left={`Question ${i + 1}/${list.length}`} right={`${score} point${score > 1 ? 's' : ''}`} c={c} />
      <Text style={[styles.big, { color: c.ink }]}>{q.q}</Text>
      {showChapter && <Text style={{ color: c.mute, marginTop: -8, marginBottom: 12 }}>{q.ch.t}</Text>}
      <View style={styles.opts}>
        {opts.map((o) => (
          <Opt
            key={o}
            label={o}
            c={c}
            v={v}
            disabled={answered}
            state={answered ? (o === q.a ? 'ok' : o === picked ? 'ko' : undefined) : undefined}
            onPress={() => {
              setPicked(o);
              if (o === q.a) setScore((s) => s + 1);
            }}
          />
        ))}
      </View>
      {answered && (
        <>
          <Text style={[styles.fb, { color: picked === q.a ? v.ok : v.red }]}>
            {picked === q.a ? 'Bonne réponse' : `Réponse : ${q.a}`}
          </Text>
          <Button
            label={i + 1 < list.length ? 'Question suivante' : 'Voir le score'}
            onPress={next}
            style={{ backgroundColor: v.blue, borderColor: v.blue, marginTop: 12 }}
          />
        </>
      )}
    </FadeIn>
  );
}

// ---------- Frise à remettre dans l'ordre ----------
/** Tire n événements de dates différentes. */
function pickEvents(evs: Ev[], n: number) {
  const out: Ev[] = [];
  const ks = new Set<number>();
  for (const e of shuffle(evs)) {
    if (!ks.has(e.k)) {
      ks.add(e.k);
      out.push(e);
    }
    if (out.length === n) break;
  }
  return out;
}

export function Chrono({ evs, n, onRestart }: { evs: Ev[]; n: number; onRestart: () => void }) {
  const c = useColors();
  const v = useVeColors();
  const { addXp } = useVeProgress();
  const set = useMemo(() => pickEvents(evs, n), [evs, n]);
  const sorted = useMemo(() => set.slice().sort((a, b) => a.k - b.k), [set]);
  const [pool, setPool] = useState(() => shuffle(set));
  const [got, setGot] = useState<Ev[]>([]);
  const fin = got.length === set.length;
  const good = fin ? got.filter((e, j) => e.k === sorted[j].k).length : 0;

  const take = (j: number) => {
    const e = pool[j];
    const nextGot = [...got, e];
    setPool(pool.filter((_, k) => k !== j));
    setGot(nextGot);
    if (nextGot.length === set.length && nextGot.every((x, k) => x.k === sorted[k].k)) addXp(15);
  };

  return (
    <View>
      <Text style={[styles.hint, { color: c.mute }]}>
        {fin
          ? `Résultat : ${good} sur ${set.length} à la bonne place.`
          : 'Touche les événements du plus ancien au plus récent.'}
      </Text>
      {got.map((e, j) => {
        const okp = fin && e.k === sorted[j].k;
        return (
          <View
            key={j}
            style={[
              styles.picked,
              {
                borderColor: fin ? (okp ? v.ok : v.red) : c.line,
                backgroundColor: fin ? (okp ? v.okBg : v.koBg) : v.soft,
              },
            ]}
          >
            <Text style={[styles.pickedLab, { color: v.blue }]}>{fin ? e.lab : `${j + 1}.`}</Text>
            <Text style={[styles.pickedText, { color: c.ink }]}>{e.t}</Text>
          </View>
        );
      })}
      {fin ? (
        <>
          {good < set.length && (
            <>
              <Text style={[styles.hint, { color: c.mute, marginTop: 10 }]}>Le bon ordre :</Text>
              {sorted.map((e, j) => (
                <View key={j} style={[styles.picked, { borderColor: c.line, backgroundColor: c.bg }]}>
                  <Text style={[styles.pickedLab, { color: v.blue }]}>{e.lab}</Text>
                  <Text style={[styles.pickedText, { color: c.ink }]}>{e.t}</Text>
                </View>
              ))}
            </>
          )}
          <Button
            label="Nouvelle frise"
            onPress={onRestart}
            style={{ backgroundColor: v.blue, borderColor: v.blue, marginTop: 12 }}
          />
        </>
      ) : (
        <>
          <View style={[styles.opts, { marginTop: got.length ? 12 : 0 }]}>
            {pool.map((e, j) => (
              <Opt key={`${e.k}-${e.t}`} label={e.t} onPress={() => take(j)} c={c} v={v} />
            ))}
          </View>
          {got.length > 0 && (
            <Button
              ghost
              label="Annuler le dernier"
              style={{ marginTop: 12 }}
              onPress={() => {
                setPool([...pool, got[got.length - 1]]);
                setGot(got.slice(0, -1));
              }}
            />
          )}
        </>
      )}
    </View>
  );
}

// ---------- Associer ----------
export function Assoc({ ch, onRestart }: { ch: Chapter; onRestart: () => void }) {
  const c = useColors();
  const v = useVeColors();
  const { addXp } = useVeProgress();
  const set = useMemo(() => shuffle(ch.pairs).slice(0, 5), [ch]);
  const left = useMemo(() => shuffle(set.map((p, j) => ({ j, t: p[0] }))), [set]);
  const right = useMemo(() => shuffle(set.map((p, j) => ({ j, t: p[1] }))), [set]);
  const [sel, setSel] = useState<number | null>(null);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [err, setErr] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const fin = found.size === set.length;

  useEffect(() => {
    if (wrong == null) return;
    const t = setTimeout(() => setWrong(null), 500);
    return () => clearTimeout(t);
  }, [wrong]);

  const pickRight = (j: number) => {
    if (sel == null) return;
    if (j === sel) {
      const f = new Set(found).add(sel);
      setFound(f);
      setSel(null);
      if (f.size === set.length) addXp(15);
    } else {
      setErr((e) => e + 1);
      setWrong(j);
    }
  };

  return (
    <View>
      <Text style={[styles.hint, { color: c.mute }]}>
        {fin
          ? `Bravo, tout est associé avec ${err} erreur${err > 1 ? 's' : ''}.`
          : 'Touche un élément à gauche puis sa correspondance à droite.'}
      </Text>
      <View style={styles.cols}>
        <View style={styles.col}>
          {left.map((x) => (
            <Opt
              key={x.j}
              label={x.t}
              c={c}
              v={v}
              disabled={found.has(x.j)}
              state={found.has(x.j) ? 'gone' : sel === x.j ? 'sel' : undefined}
              onPress={() => setSel(x.j)}
            />
          ))}
        </View>
        <View style={styles.col}>
          {right.map((x) => (
            <Opt
              key={x.j}
              label={x.t}
              c={c}
              v={v}
              disabled={found.has(x.j)}
              state={found.has(x.j) ? 'gone' : wrong === x.j ? 'ko' : undefined}
              onPress={() => pickRight(x.j)}
            />
          ))}
        </View>
      </View>
      {fin && (
        <Button
          label="Rejouer"
          onPress={onRestart}
          style={{ backgroundColor: v.blue, borderColor: v.blue, marginTop: 16 }}
        />
      )}
    </View>
  );
}

// ---------- Duel des dates ----------
export function Duel({ events, onRestart }: { events: { y: number; t: string }[]; onRestart: () => void }) {
  const c = useColors();
  const v = useVeColors();
  const { addXp } = useVeProgress();
  const evs = useMemo(() => shuffle(events).slice(0, 10), [events]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [end, setEnd] = useState(false);
  const years = useMemo(() => {
    const e = evs[i];
    if (!e) return [];
    return yearOptions(e.y);
  }, [evs, i]);

  if (end || !evs.length) {
    return (
      <EndPanel score={`${score}/${evs.length}`} title="Duel des dates terminé" action="Rejouer" onAction={onRestart} />
    );
  }
  const e = evs[i];
  return (
    <View>
      <Prog left={`Événement ${i + 1}/${evs.length}`} right={`${score} point${score > 1 ? 's' : ''}`} c={c} />
      <Text style={[styles.big, { color: c.ink }]}>{e.t}</Text>
      <View style={styles.grid2}>
        {years.map((y) => (
          <View key={y} style={styles.gridCell}>
            <Opt
              label={String(y)}
              big
              c={c}
              v={v}
              disabled={picked != null}
              state={picked != null ? (y === e.y ? 'ok' : y === picked ? 'ko' : undefined) : undefined}
              onPress={() => {
                setPicked(y);
                if (y === e.y) setScore((s) => s + 1);
              }}
            />
          </View>
        ))}
      </View>
      {picked != null && (
        <Button
          label={i + 1 < evs.length ? 'Suivant' : 'Voir le score'}
          style={{ backgroundColor: v.blue, borderColor: v.blue, marginTop: 14 }}
          onPress={() => {
            if (i + 1 < evs.length) {
              setI(i + 1);
              setPicked(null);
            } else {
              addXp(score * 5);
              setEnd(true);
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  prog: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  progText: { fontSize: 14, fontWeight: '600' },
  panel: { borderWidth: 1, borderRadius: 16, padding: 18, gap: 12 },
  score: { fontSize: 52, fontWeight: '800', lineHeight: 58 },
  panelTitle: { fontSize: 20, fontWeight: '800' },
  card: { borderWidth: 1, borderRadius: 16, padding: 18, gap: 14 },
  tag: { fontSize: 13, fontWeight: '700' },
  cardQ: { fontSize: 21, lineHeight: 28, fontWeight: '700' },
  cardA: { fontSize: 19, lineHeight: 26, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, minHeight: 50, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  halfText: { fontWeight: '800', fontSize: 16 },
  big: { fontSize: 21, lineHeight: 28, fontWeight: '700', marginBottom: 16 },
  opts: { gap: 10 },
  opt: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: 'center',
  },
  optText: { fontSize: 16, lineHeight: 22 },
  fb: { fontSize: 16, fontWeight: '700', marginTop: 14 },
  hint: { fontSize: 15, lineHeight: 21, marginBottom: 12 },
  picked: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  pickedLab: { fontWeight: '800', minWidth: 44 },
  pickedText: { flex: 1, fontSize: 15, lineHeight: 21 },
  cols: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 10 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  gridCell: { width: '50%', padding: 5 },
});
