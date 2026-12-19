import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { depth, FadeIn, PressScale, Reaction } from '../anim';
import { shuffled, stopSpeech } from '../../lib/anglais';
import {
  entriesUpTo,
  KIND_LABEL,
  kindsFor,
  lexicon,
  makeSession,
  MAX_BOX,
  search,
  typedOk,
  verbOk,
  wordByWord,
} from '../../lib/assistant';
import type { Entry, Kind, Memory, Q } from '../../lib/assistant';
import { useCourse, useEnColors } from '../../lib/course';
import { hasPersons, learn, paradigm, personSource } from '../../lib/conjugation';
import { canReview } from '../../lib/corrector';
import { ReviewPanel } from './ReviewPanel';
import { useColors } from '../../lib/colors';
import { currentWeek, useEnProgress } from '../../lib/enProgress';
import { T } from '../../lib/theme';
import { column, useBleed } from '../../lib/screen';

type Tab = 'traduire' | 'exercices' | 'corriger';
/** Réponse à une question ; `show` : ce qu'il faut retenir, quand ce n'est pas une entrée du lexique. */
type Result = { key: string; ok: boolean; show?: [string, string] };

/** Assistant hors ligne d'un cours de langue : dictionnaire et exercices générés à partir du cours. */
export function LangAssistant() {
  const bleed = useBleed(20);
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const [tab, setTab] = useState<Tab>('traduire');
  useEffect(() => stopSpeech, []);
  const n = lexicon(C).length;

  return (
    <ScrollView
      contentContainerStyle={[{ paddingBottom: 48 }, column]}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.head, { backgroundColor: e.deep }, bleed]}>
        <Text style={styles.h1}>Assistant {C.lang}</Text>
        <Text style={[styles.sub, { color: e.onDeep }]}>
          Fonctionne sans connexion. Il connaît les {n} mots, phrases et verbes du cours, et seulement eux : ses
          réponses sont toujours celles du cours.
        </Text>
        <View style={styles.tabs}>
          {(
            [
              ['traduire', 'Traduire'],
              ['exercices', 'Exercices'],
              ...(canReview(C) ? [['corriger', 'Corriger']] : []),
            ] as [Tab, string][]
          ).map(([k, label]) => (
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
        {tab === 'traduire' ? <Translate /> : tab === 'exercices' ? <Exercises /> : <Correct />}
      </View>
    </ScrollView>
  );
}

// ---------- Traduire ----------

function SpeakBtn({ text }: { text: string }) {
  const c = useColors();
  const e = useEnColors();
  const { speak, say = (x: string) => x } = useCourse();
  if (!speak) return null;
  return (
    <Pressable
      onPress={() => speak(say(text))}
      accessibilityRole="button"
      accessibilityLabel={`Écouter ${text}`}
      style={[styles.sp, { borderColor: c.line }]}
    >
      <Text style={{ color: e.blue, fontSize: 13 }}>▶</Text>
    </Pressable>
  );
}

function EntryRow({ x }: { x: Entry }) {
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.row, { backgroundColor: e.soft }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.rowT, { color: c.ink }]}>{x.t}</Text>
        <Text style={{ color: c.ink, fontSize: 15 }}>{x.fr}</Text>
        <Text style={{ color: c.mute, fontSize: 12 }}>
          {x.verb ? `Verbe · ${x.verb.forms.join(' – ')}` : `Semaine ${x.n}`}
        </Text>
        {x.verb && hasPersons(C) && (
          <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" style={{ paddingVertical: 4 }}>
            <Text style={{ color: e.blue, fontWeight: '700', fontSize: 13 }}>
              {open ? 'Masquer la conjugaison' : 'Voir la conjugaison complète'}
            </Text>
          </Pressable>
        )}
        {open &&
          x.verb &&
          paradigm(C, x.verb).map((t) => (
            <View key={t.label} style={{ marginTop: 4 }}>
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>{t.label}</Text>
              {t.rows.map(([p, f]) => (
                <Text key={p} style={{ color: c.ink, fontSize: 14 }}>
                  <Text style={{ color: c.mute }}>{p} : </Text>
                  {f}
                </Text>
              ))}
            </View>
          ))}
        {open && (
          <Text style={{ color: c.mute, fontSize: 12 }}>
            Autres personnes d’après le tableau de la {personSource(C)}.
          </Text>
        )}
      </View>
      <SpeakBtn text={x.t} />
    </View>
  );
}

// ---------- Corriger ----------

function Correct() {
  const c = useColors();
  const C = useCourse();
  const { state } = useEnProgress();
  const [t, setT] = useState('');
  const dt = useDeferredValue(t);
  return (
    <View style={{ paddingTop: 16, gap: 10 }}>
      <Text style={{ color: c.mute, fontSize: 14, lineHeight: 20 }}>
        Écris quelques phrases en {C.lang} : l’assistant souligne les mots qui ne sont pas dans le cours, propose une
        correction pour les fautes de frappe et repère les mots français.
      </Text>
      <TextInput
        value={t}
        onChangeText={setT}
        multiline
        textAlignVertical="top"
        placeholder={`Ton texte en ${C.lang}`}
        placeholderTextColor={c.mute}
        autoCorrect={false}
        spellCheck={false}
        accessibilityLabel="Texte à corriger"
        style={[styles.area, { color: c.ink, borderColor: c.line, backgroundColor: c.bg }]}
      />
      {C.letters && <Letters onPick={(l) => setT((x) => x + l)} />}
      {dt.trim() !== '' && <ReviewPanel text={dt} week={currentWeek(state)} onChange={setT} />}
    </View>
  );
}

function Translate() {
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const hits = useMemo(() => search(C, dq), [C, dq]);
  const wbw = useMemo(() => wordByWord(C, dq), [C, dq]);
  const exact = hits.length > 0 && hits[0].score < 1000;

  return (
    <View style={{ paddingTop: 16, gap: 10 }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={`Un mot en français ou en ${C.lang}`}
        placeholderTextColor={c.mute}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        accessibilityLabel="Mot ou phrase à traduire"
        style={[styles.search, { color: c.ink, borderColor: c.line, backgroundColor: c.bg }]}
      />
      {C.letters && <Letters onPick={(l) => setQ((x) => x + l)} />}
      {!dq.trim() ? (
        <Text style={{ color: c.mute, fontSize: 14, lineHeight: 20 }}>
          Tape un mot dans un sens ou dans l’autre : « {C.cube[0]} » ou « {lexicon(C)[0]?.fr.split(/[,/(]/)[0].trim()} ».
          Les fautes de frappe sont tolérées. Pour une phrase, l’assistant donne aussi le sens mot à mot.
        </Text>
      ) : (
        <>
          {wbw.length > 0 && !exact && (
            <View style={[styles.box, { backgroundColor: e.soft }]}>
              <Text style={[styles.boxTitle, { color: c.ink }]}>Mot à mot</Text>
              {wbw.map(({ w, e: x }, i) => (
                <Text key={`${w}${i}`} style={{ color: c.ink, fontSize: 15, lineHeight: 22 }}>
                  <Text style={{ fontWeight: '700' }}>{w}</Text>
                  {' → '}
                  {x ? (
                    plainEq(w, x.t) ? x.fr : x.t
                  ) : (
                    <Text style={{ color: c.mute }}>pas dans le cours</Text>
                  )}
                </Text>
              ))}
              <Text style={{ color: c.mute, fontSize: 12, marginTop: 4 }}>
                Le mot à mot donne une idée du sens, pas une traduction exacte.
              </Text>
            </View>
          )}
          {hits.length ? (
            hits.map((h) => <EntryRow key={h.e.key} x={h.e} />)
          ) : (
            <Text style={{ color: c.mute, fontSize: 14 }}>
              Aucun mot du cours ne correspond. L’assistant ne traduit que ce qui est dans les 12 semaines et la fiche
              des verbes.
            </Text>
          )}
        </>
      )}
    </View>
  );
}

/** Le mot tapé est-il le texte de l'entrée dans la langue étudiée (et non sa traduction) ? */
function plainEq(w: string, t: string) {
  const p = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return p(t).includes(p(w));
}

function Letters({ onPick }: { onPick: (l: string) => void }) {
  const c = useColors();
  const e = useEnColors();
  const { letters } = useCourse();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {letters?.map((l) => (
        <Pressable
          key={l}
          onPress={() => onPick(l)}
          accessibilityRole="button"
          accessibilityLabel={`Ajouter ${l}`}
          style={[styles.letter, { backgroundColor: e.soft, borderColor: c.line }]}
        >
          <Text style={{ color: c.ink, fontSize: 18 }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---------- Mémoire ----------

/** Niveau de chaque mot (0 à 5), sauvegardé sur le téléphone. */
function useMemory() {
  const C = useCourse();
  const KEY = `${C.storageKey}.assistant`;
  const [mem, setMem] = useState<Memory>({});
  const loaded = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v && setMem(JSON.parse(v)))
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, [KEY]);
  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(mem)).catch(() => {});
  }, [mem, KEY]);
  const record = useCallback((rs: Result[]) => {
    setMem((m) => {
      const n = { ...m };
      rs.forEach(({ key, ok }) => {
        n[key] = ok ? Math.min(MAX_BOX, (n[key] ?? 0) + 1) : 0;
      });
      return n;
    });
  }, []);
  return { mem, record };
}

// ---------- Exercices ----------

function Exercises() {
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const { state, setKnown, setVerb } = useEnProgress();
  const { mem, record } = useMemory();
  const [upTo, setUpTo] = useState(() => currentWeek(state));
  const [weakOnly, setWeakOnly] = useState(false);
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [session, setSession] = useState<{ id: number; qs: Q[] } | null>(null);
  const [done, setDone] = useState<Result[] | null>(null);
  const [empty, setEmpty] = useState(false);

  const pool = entriesUpTo(C, upTo);
  const weak = pool.filter((x) => mem[x.key] != null && mem[x.key] <= 1).length;
  const mastered = pool.filter((x) => (mem[x.key] ?? 0) >= 4).length;

  const start = () => {
    const qs = makeSession(C, mem, { upTo, weakOnly, kinds });
    setEmpty(!qs.length);
    setDone(null);
    if (qs.length) setSession((s) => ({ id: (s?.id ?? 0) + 1, qs }));
  };
  const finish = (rs: Result[]) => {
    record(rs);
    // Les erreurs rejoignent les « cartes à revoir » et les erreurs du quiz de verbes du cours.
    rs.forEach(({ key, ok }) => {
      if (key.startsWith('c|') && !ok) setKnown(key.slice(2), 0);
      if (key.startsWith('v|')) setVerb(key.slice(2), ok ? 1 : 0);
    });
    setDone(rs);
    setSession(null);
  };
  const toggle = (k: Kind) => setKinds((ks) => (ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]));

  if (session) return <Runner key={session.id} qs={session.qs} onDone={finish} onQuit={() => setSession(null)} />;

  return (
    <View style={{ paddingTop: 16, gap: 12 }}>
      {done && <Summary rs={done} />}
      <View style={[styles.box, { backgroundColor: e.soft }]}>
        <Text style={[styles.boxTitle, { color: c.ink }]}>Programme couvert</Text>
        <View style={styles.stepper}>
          <Pressable
            onPress={() => setUpTo((u) => Math.max(1, u - 1))}
            accessibilityRole="button"
            accessibilityLabel="Une semaine de moins"
            style={[styles.step, { borderColor: c.line, backgroundColor: c.bg }]}
          >
            <Text style={{ color: c.ink, fontSize: 20 }}>−</Text>
          </Pressable>
          <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700', flex: 1, textAlign: 'center' }}>
            Semaines 1 à {upTo}
          </Text>
          <Pressable
            onPress={() => setUpTo((u) => Math.min(12, u + 1))}
            accessibilityRole="button"
            accessibilityLabel="Une semaine de plus"
            style={[styles.step, { borderColor: c.line, backgroundColor: c.bg }]}
          >
            <Text style={{ color: c.ink, fontSize: 20 }}>+</Text>
          </Pressable>
        </View>
        <Text style={{ color: c.mute, fontSize: 13 }}>
          {pool.length} mots et verbes · {mastered} bien sus · {weak} à retravailler
        </Text>
      </View>

      <Text style={[styles.label, { color: c.ink }]}>Types d’exercices</Text>
      <View style={styles.chips}>
        <Chip label="Tout mélanger" on={!kinds.length} onPress={() => setKinds([])} />
        {kindsFor(C).map((k) => (
          <Chip key={k} label={KIND_LABEL[k]} on={kinds.includes(k)} onPress={() => toggle(k)} />
        ))}
      </View>
      <Chip
        label={`Seulement mes points faibles (${weak})`}
        on={weakOnly}
        onPress={() => setWeakOnly((w) => !w)}
      />
      {empty && (
        <Text style={{ color: e.red, fontWeight: '600' }}>
          {weakOnly ? 'Aucun point faible dans cette sélection : bravo !' : 'Rien à proposer avec ces réglages.'}
        </Text>
      )}
      <PressScale onPress={start} style={[styles.go, depth, { backgroundColor: e.red }]} accessibilityRole="button">
        <Text style={{ color: T.onAccent, fontWeight: '800', fontSize: 16 }}>
          {done ? 'Nouvelle série de 10' : 'Lancer une série de 10'}
        </Text>
      </PressScale>
      <Text style={{ color: c.mute, fontSize: 13, lineHeight: 19 }}>
        Chaque série est nouvelle. Les mots ratés reviennent plus souvent et sont ajoutés aux cartes à revoir.
      </Text>
      <Text style={{ color: c.mute, fontSize: 12, lineHeight: 17 }}>
        Conjugaison calculée par l’assistant :{' '}
        {learn(C)
          .map((m) =>
            m.active
              ? `${m.label}, activée (${m.right} / ${m.tested} justes en test)`
              : `${m.label}, désactivée (pas assez fiable)`,
          )
          .join(' · ')}
        .
      </Text>
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const c = useColors();
  const e = useEnColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.chip, { backgroundColor: on ? e.blue : e.soft, alignSelf: 'flex-start' }]}
    >
      <Text style={{ color: on ? c.bg : c.ink, fontWeight: '700', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

function Summary({ rs }: { rs: Result[] }) {
  const e = useEnColors();
  const C = useCourse();
  const ok = rs.filter((r) => r.ok).length;
  const byKey = useMemo(() => new Map(lexicon(C).map((x) => [x.key, x])), [C]);
  const missed = [...new Map(rs.filter((r) => !r.ok).map((r) => [r.key, r])).values()]
    .map((r) => {
      const x = byKey.get(r.key);
      return x ? { key: r.key, t: x.t, fr: x.fr } : r.show ? { key: r.key, t: r.show[0], fr: r.show[1] } : null;
    })
    .filter((x): x is { key: string; t: string; fr: string } => !!x);
  return (
    <FadeIn style={[styles.box, depth, { backgroundColor: e.deep }]}>
      <Text style={styles.score}>
        {ok} / {rs.length}
      </Text>
      <Text style={{ color: e.onDeep, fontSize: 15 }}>
        {ok === rs.length ? 'Sans faute !' : ok >= rs.length * 0.7 ? 'Bien joué.' : 'Continue, ça rentre.'}
      </Text>
      {missed.length > 0 && (
        <View style={{ gap: 6, marginTop: 10 }}>
          <Text style={{ color: T.ink, fontWeight: '800' }}>À retenir</Text>
          {missed.map((x) => (
            <Text key={x.key} style={{ color: T.ink, fontSize: 15 }}>
              <Text style={{ fontWeight: '700' }}>{x.t}</Text> : {x.fr}
            </Text>
          ))}
        </View>
      )}
    </FadeIn>
  );
}

// ---------- Déroulé d'une série ----------

function Runner({ qs, onDone, onQuit }: { qs: Q[]; onDone: (rs: Result[]) => void; onQuit: () => void }) {
  const c = useColors();
  const e = useEnColors();
  const [i, setI] = useState(0);
  const [rs, setRs] = useState<Result[]>([]);
  const [answered, setAnswered] = useState<Result[] | null>(null);
  const q = qs[i];

  const next = () => {
    const all = [...rs, ...(answered ?? [])];
    setAnswered(null);
    if (i + 1 >= qs.length) onDone(all);
    else {
      setRs(all);
      setI(i + 1);
    }
  };

  return (
    <View style={{ paddingTop: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.mute, fontWeight: '700' }}>
          {i + 1} / {qs.length} · {q.kind === 'paires' ? KIND_LABEL.paires : KIND_LABEL[q.kind]}
        </Text>
        <Pressable onPress={onQuit} accessibilityRole="button" hitSlop={8}>
          <Text style={{ color: c.mute, textDecorationLine: 'underline' }}>Arrêter</Text>
        </Pressable>
      </View>
      <View style={[styles.pb, { backgroundColor: c.line }]}>
        <View style={{ width: `${(i / qs.length) * 100}%`, height: '100%', backgroundColor: e.ok }} />
      </View>
      <FadeIn key={i} duration={320}>
        <Question q={q} onAnswer={setAnswered} locked={!!answered} />
      </FadeIn>
      {answered && (
        <PressScale onPress={next} style={[styles.go, { backgroundColor: e.blue }]} accessibilityRole="button">
          <Text style={{ color: c.bg, fontWeight: '700', fontSize: 16 }}>
            {i + 1 >= qs.length ? 'Voir le résultat' : 'Question suivante →'}
          </Text>
        </PressScale>
      )}
    </View>
  );
}

type QProps = { q: Q; onAnswer: (rs: Result[]) => void; locked: boolean };

function Question({ q, onAnswer, locked }: QProps) {
  switch (q.kind) {
    case 'qcmFr':
    case 'qcmCible':
    case 'ecoute':
      return <Choice q={q} onAnswer={onAnswer} locked={locked} />;
    case 'ecrire':
      return <Write q={q} onAnswer={onAnswer} locked={locked} />;
    case 'verbe':
      return <Write q={q} onAnswer={onAnswer} locked={locked} />;
    case 'ordre':
      return <Order q={q} onAnswer={onAnswer} locked={locked} />;
    case 'trou':
      return <Hole q={q} onAnswer={onAnswer} locked={locked} />;
    case 'paires':
      return <Pairs q={q} onAnswer={onAnswer} />;
  }
}

function Prompt({ kicker, text, speakText }: { kicker: string; text?: string; speakText?: string }) {
  const e = useEnColors();
  const { speak, say = (x: string) => x } = useCourse();
  return (
    <View style={[styles.qcard, depth, { backgroundColor: e.deep }]}>
      <Text style={{ color: e.kicker, fontWeight: '700', fontSize: 13 }}>{kicker}</Text>
      {text != null && <Text style={[styles.qtext, text.length > 40 && { fontSize: 20 }]}>{text}</Text>}
      {speak && speakText && (
        <Pressable
          onPress={() => speak(say(speakText))}
          style={[styles.say, { backgroundColor: e.ok }]}
          accessibilityRole="button"
        >
          <Text style={{ color: T.onAccent, fontWeight: '700' }}>▶ Écouter</Text>
        </Pressable>
      )}
    </View>
  );
}

function Options({
  options,
  answer,
  picked,
  onPick,
}: {
  options: string[];
  answer: string;
  picked: string | null;
  onPick: (o: string) => void;
}) {
  const c = useColors();
  const e = useEnColors();
  return (
    <View style={{ gap: 8 }}>
      {options.map((o) => {
        const good = picked != null && o === answer;
        const bad = picked === o && o !== answer;
        return (
          <Reaction key={o} state={good ? 'ok' : bad ? 'ko' : undefined}>
            <PressScale
              onPress={() => picked == null && onPick(o)}
              accessibilityRole="button"
              accessibilityState={{ disabled: picked != null }}
              style={[
                styles.opt,
                {
                  backgroundColor: good ? e.ok : bad ? e.red : c.bg,
                  borderColor: good ? e.ok : bad ? e.red : c.line,
                },
              ]}
            >
              <Text style={{ color: good || bad ? T.onAccent : c.ink, fontSize: 16 }}>{o}</Text>
            </PressScale>
          </Reaction>
        );
      })}
    </View>
  );
}

function Choice({ q, onAnswer }: QProps & { q: Extract<Q, { kind: 'qcmFr' | 'qcmCible' | 'ecoute' }> }) {
  const C = useCourse();
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    if (q.kind === 'ecoute' && C.speak) void C.speak((C.say ?? ((x: string) => x))(q.e.t));
  }, [q, C]);
  const kicker =
    q.kind === 'qcmFr'
      ? `Comment dit-on en ${C.lang} ?`
      : q.kind === 'ecoute'
        ? 'Écoute et choisis ce que tu as entendu'
        : 'Que veut dire ?';
  return (
    <View style={{ gap: 12 }}>
      <Prompt
        kicker={kicker}
        text={q.kind === 'ecoute' ? (picked ? q.e.t : undefined) : q.prompt}
        speakText={q.kind === 'qcmFr' ? (picked ? q.e.t : undefined) : q.e.t}
      />
      <Options
        options={q.options}
        answer={q.answer}
        picked={picked}
        onPick={(o) => {
          setPicked(o);
          onAnswer([{ key: q.e.key, ok: o === q.answer }]);
        }}
      />
    </View>
  );
}

function Write({ q, onAnswer, locked }: QProps & { q: Extract<Q, { kind: 'ecrire' | 'verbe' }> }) {
  const c = useColors();
  const e = useEnColors();
  const C = useCourse();
  const [v, setV] = useState('');
  const [res, setRes] = useState<boolean | null>(null);
  const answer = q.kind === 'verbe' ? q.answer : q.answers.join(' · ');
  const key = q.kind === 'verbe' ? q.key : q.e.key;
  const show: [string, string] | undefined =
    q.kind === 'verbe' ? [q.answer, `${q.inf.split(' · ')[0]}, ${q.label.toLowerCase()}`] : undefined;
  const check = () => {
    if (locked || !v.trim()) return;
    const ok = q.kind === 'verbe' ? verbOk(C, v, q.answer) : typedOk(C, v, q.answers);
    setRes(ok);
    onAnswer([{ key, ok, show }]);
  };
  return (
    <View style={{ gap: 12 }}>
      {q.kind === 'verbe' ? (
        <>
          <Prompt kicker={`${q.label} de ce verbe`} text={`${q.inf} (${q.fr})`} speakText={q.inf} />
          {q.src === 'modèle' && (
            <Text style={{ color: c.mute, fontSize: 13, lineHeight: 18 }}>
              Ce verbe n’est pas dans la fiche : sa forme a été calculée par l’assistant, d’après les verbes qui
              se conjuguent comme lui.
            </Text>
          )}
        </>
      ) : (
        <Prompt kicker={`Écris en ${C.lang}`} text={q.prompt} />
      )}
      <Reaction state={res == null ? undefined : res ? 'ok' : 'ko'}>
        <TextInput
          value={v}
          onChangeText={setV}
          editable={!locked}
          autoCorrect={false}
          autoCapitalize="none"
          spellCheck={false}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={check}
          placeholder="Ta réponse"
          placeholderTextColor={c.mute}
          accessibilityLabel="Ta réponse"
          style={[
            styles.qin,
            { color: c.ink, backgroundColor: c.bg, borderColor: res == null ? c.line : res ? e.ok : e.red },
          ]}
        />
      </Reaction>
      {C.letters && !locked && <Letters onPick={(l) => setV((x) => x + l)} />}
      {res != null && (
        <View style={{ gap: 6 }}>
          <Text style={{ color: res ? e.ok : e.red, fontWeight: '700', fontSize: 15 }}>
            {res ? 'Correct' : `Réponse : ${answer}`}
          </Text>
          {!res && (
            <Pressable
              onPress={() => {
                setRes(true);
                onAnswer([{ key, ok: true, show }]);
              }}
              accessibilityRole="button"
              style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
            >
              <Text style={{ color: c.mute, textDecorationLine: 'underline' }}>J’avais juste (autre formulation)</Text>
            </Pressable>
          )}
        </View>
      )}
      {res == null && (
        <PressScale
          onPress={check}
          disabled={!v.trim()}
          style={[styles.go, { backgroundColor: e.blue, opacity: v.trim() ? 1 : 0.5 }]}
          accessibilityRole="button"
        >
          <Text style={{ color: c.bg, fontWeight: '700', fontSize: 16 }}>Vérifier</Text>
        </PressScale>
      )}
    </View>
  );
}

function Order({ q, onAnswer, locked }: QProps & { q: Extract<Q, { kind: 'ordre' }> }) {
  const c = useColors();
  const e = useEnColors();
  // Indices des tuiles posées, dans l'ordre.
  const [line, setLine] = useState<number[]>([]);
  const [res, setRes] = useState<boolean | null>(null);
  const full = line.length === q.tiles.length;
  const check = () => {
    const ok = line.map((k) => q.tiles[k]).join(' ') === q.answer.join(' ');
    setRes(ok);
    onAnswer([{ key: q.e.key, ok }]);
  };
  return (
    <View style={{ gap: 12 }}>
      <Prompt kicker="Remets les mots dans l’ordre pour dire" text={q.prompt} />
      <View
        style={[
          styles.line,
          { borderColor: res == null ? c.line : res ? e.ok : e.red, backgroundColor: c.bg },
        ]}
      >
        {line.map((k, j) => (
          <Pressable
            key={k}
            disabled={locked}
            onPress={() => setLine((l) => l.filter((_, x) => x !== j))}
            accessibilityRole="button"
            style={[styles.tile, { backgroundColor: e.blue }]}
          >
            <Text style={{ color: c.bg, fontSize: 16, fontWeight: '600' }}>{q.tiles[k]}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.tiles}>
        {q.tiles.map((w, k) =>
          line.includes(k) ? (
            <View key={k} style={[styles.tile, { backgroundColor: c.line }]}>
              <Text style={{ color: 'transparent', fontSize: 16 }}>{w}</Text>
            </View>
          ) : (
            <Pressable
              key={k}
              disabled={locked}
              onPress={() => setLine((l) => [...l, k])}
              accessibilityRole="button"
              style={[styles.tile, { backgroundColor: e.soft, borderWidth: 1, borderColor: c.line }]}
            >
              <Text style={{ color: c.ink, fontSize: 16, fontWeight: '600' }}>{w}</Text>
            </Pressable>
          ),
        )}
      </View>
      {res != null && (
        <Text style={{ color: res ? e.ok : e.red, fontWeight: '700', fontSize: 15 }}>
          {res ? 'Correct' : `Réponse : ${q.answer.join(' ')}`}
        </Text>
      )}
      {res == null && (
        <PressScale
          onPress={check}
          disabled={!full}
          style={[styles.go, { backgroundColor: e.blue, opacity: full ? 1 : 0.5 }]}
          accessibilityRole="button"
        >
          <Text style={{ color: c.bg, fontWeight: '700', fontSize: 16 }}>Vérifier</Text>
        </PressScale>
      )}
    </View>
  );
}

function Hole({ q, onAnswer }: QProps & { q: Extract<Q, { kind: 'trou' }> }) {
  const e = useEnColors();
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.qcard, depth, { backgroundColor: e.deep }]}>
        <Text style={{ color: e.kicker, fontWeight: '700', fontSize: 13 }}>Complète la phrase</Text>
        <Text style={[styles.qtext, { fontSize: 22 }]}>
          {q.before ? q.before + ' ' : ''}
          <Text style={{ color: e.kicker }}>{picked ? q.answer : '____'}</Text>
          {q.after}
        </Text>
        <Text style={{ color: e.onDeep, marginTop: 6, fontSize: 14 }}>{q.fr}</Text>
      </View>
      <Options
        options={q.options}
        answer={q.answer}
        picked={picked}
        onPick={(o) => {
          setPicked(o);
          onAnswer([{ key: q.e.key, ok: o === q.answer }]);
        }}
      />
    </View>
  );
}

function Pairs({ q, onAnswer }: { q: Extract<Q, { kind: 'paires' }>; onAnswer: (rs: Result[]) => void }) {
  const c = useColors();
  const e = useEnColors();
  const [right] = useState(() => shuffled(q.items));
  const [left] = useState(() => shuffled(q.items));
  const [sel, setSel] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [errors, setErrors] = useState(0);

  const pickRight = (k: string) => {
    if (!sel || matched.includes(k)) return;
    if (k === sel) {
      const m = [...matched, k];
      setMatched(m);
      setSel(null);
      if (m.length === q.items.length) onAnswer(q.items.map((x) => ({ key: x.key, ok: !missed.includes(x.key) })));
    } else {
      setMissed((ms) => [...new Set([...ms, sel, k])]);
      setErrors((n) => n + 1);
      setFlash(k);
      setTimeout(() => setFlash(null), 450);
    }
  };
  const cell = (x: Entry, text: string, side: 'l' | 'r') => {
    const done = matched.includes(x.key);
    const on = side === 'l' && sel === x.key;
    const bad = side === 'r' && flash === x.key;
    return (
      <Reaction key={x.key} state={bad ? 'ko' : done ? 'ok' : undefined}>
        <Pressable
          disabled={done}
          onPress={() => (side === 'l' ? setSel(x.key) : pickRight(x.key))}
          accessibilityRole="button"
          accessibilityState={{ selected: on, disabled: done }}
          style={[
            styles.pair,
            {
              backgroundColor: done ? e.ok : on ? e.blue : bad ? e.red : c.bg,
              borderColor: done ? e.ok : on ? e.blue : c.line,
              opacity: done ? 0.55 : 1,
            },
          ]}
        >
          <Text style={{ color: done || on || bad ? T.onAccent : c.ink, fontSize: 14 }}>{text}</Text>
        </Pressable>
      </Reaction>
    );
  };
  return (
    <View style={{ gap: 12 }}>
      <Prompt kicker="Touche un mot à gauche, puis sa traduction à droite" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, gap: 8 }}>{left.map((x) => cell(x, x.t, 'l'))}</View>
        <View style={{ flex: 1, gap: 8 }}>{right.map((x) => cell(x, x.fr, 'r'))}</View>
      </View>
      {matched.length === q.items.length && (
        <Text style={{ color: errors ? e.red : e.ok, fontWeight: '700' }}>
          {errors ? `Terminé, avec ${errors} erreur${errors > 1 ? 's' : ''}.` : 'Toutes les paires sans erreur !'}
        </Text>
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
  search: { borderWidth: 2, borderRadius: 12, minHeight: 46, paddingHorizontal: 12, fontSize: 16 },
  area: { borderWidth: 2, borderRadius: 12, minHeight: 140, padding: 12, fontSize: 16, lineHeight: 23 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 14 },
  rowT: { fontSize: 17, fontWeight: '800' },
  sp: { borderWidth: 1, borderRadius: 10, width: 40, height: 36, alignItems: 'center', justifyContent: 'center' },
  letter: { borderWidth: 1, borderRadius: 10, minWidth: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  box: { borderRadius: 16, padding: 16, gap: 4 },
  boxTitle: { fontWeight: '800', fontSize: 17, marginBottom: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 },
  step: { borderWidth: 1, borderRadius: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '800', fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 12, minHeight: 40, paddingHorizontal: 14, justifyContent: 'center' },
  go: { borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  score: { color: T.ink, fontFamily: 'Georgia', fontSize: 40 },
  pb: { height: 6, borderRadius: 9, overflow: 'hidden' },
  qcard: { borderRadius: 22, padding: 22, alignItems: 'center', gap: 6 },
  qtext: { color: T.ink, fontFamily: 'Georgia', fontSize: 26, textAlign: 'center' },
  say: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, marginTop: 6 },
  opt: { borderWidth: 2, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center' },
  qin: { borderWidth: 2, borderRadius: 12, minHeight: 50, paddingHorizontal: 12, fontSize: 18 },
  line: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 14,
    minHeight: 60,
    padding: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  pair: { borderWidth: 2, borderRadius: 12, minHeight: 52, padding: 10, justifyContent: 'center' },
});
