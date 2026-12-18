import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cardKey, grade } from './anglais';
import type { EnCard } from './anglais';
import { useCourse } from './course';
import type { Course } from './course';

/** Nombre d'étapes à cocher chaque semaine (les deux cours ont le même programme). */
const NTASKS = 7;

/** État d'un exercice : valeurs saisies [question][case], résultats, « j'avais juste », vérifié. */
export type ExState = { v: string[][]; r: boolean[]; s: boolean[]; done?: boolean };
export type EnState = {
  /** Séances cochées par semaine (7 cases). */
  checks: Record<number, boolean[]>;
  /** Cartes : 1 = je sais, 0 = à revoir. */
  known: Record<string, 0 | 1>;
  /** Carnet d'erreurs par semaine. */
  notes: Record<number, string>;
  /** Verbes au quiz : 1 = su, 0 = erreur. En japonais, les kana du quiz y sont aussi, sous la clé « kana:signe ». */
  verbs: Record<string, 0 | 1>;
  /** Exercices par semaine puis par index. */
  ex: Record<number, Record<number, ExState>>;
};
const empty: EnState = { checks: {}, known: {}, notes: {}, verbs: {}, ex: {} };

export const checksOf = (S: EnState, n: number) => S.checks[n] ?? Array.from({ length: NTASKS }, () => false);
export const weekPct = (S: EnState, n: number) => Math.round((checksOf(S, n).filter(Boolean).length / NTASKS) * 100);
export const weekDone = (S: EnState, n: number) => checksOf(S, n).every(Boolean);
export const currentWeek = (S: EnState) =>
  Array.from({ length: 12 }, (_, i) => i + 1).find((n) => !weekDone(S, n)) ?? 12;

/** Cartes marquées « À revoir » dans les semaines commencées. */
export function toReview(S: EnState, C: Course): [number, EnCard][] {
  const cur = currentWeek(S);
  const out: [number, EnCard][] = [];
  C.weeks.forEach((w) => {
    if (checksOf(S, w.n).some(Boolean) || w.n <= cur)
      w.cards.forEach((c) => {
        if (S.known[cardKey(w.n, c)] === 0) out.push([w.n, c]);
      });
  });
  return out;
}

/** Score des exercices notés d'une semaine. */
export function exScore(S: EnState, n: number, C: Course) {
  let ok = 0;
  let tot = 0;
  let done = 0;
  let need = 0;
  C.exercisesOf(n).forEach((e, ei) => {
    if (e.free) return;
    need++;
    tot += e.items.length;
    const st = S.ex[n]?.[ei];
    if (st?.done) {
      ok += st.r.filter(Boolean).length;
      if (e.items.every((_, ii) => (st.v[ii] ?? []).some((x) => (x || '').trim()))) done++;
    }
  });
  return { ok, tot, done, need };
}

/** Coche « Mardi : pratique écrite » quand tous les exercices notés sont remplis et vérifiés. */
function autoTick(S: EnState, n: number, C: Course): EnState {
  const x = exScore(S, n, C);
  const c = checksOf(S, n);
  if (x.need && x.done === x.need && !c[1]) {
    const nc = c.slice();
    nc[1] = true;
    return { ...S, checks: { ...S.checks, [n]: nc } };
  }
  return S;
}

const exOf = (S: EnState, n: number, ei: number): ExState => S.ex[n]?.[ei] ?? { v: [], r: [], s: [] };
const withEx = (S: EnState, n: number, ei: number, st: ExState): EnState => ({
  ...S,
  ex: { ...S.ex, [n]: { ...(S.ex[n] ?? {}), [ei]: st } },
});

type Ctx = {
  state: EnState;
  setCheck: (n: number, i: number, v: boolean) => void;
  setKnown: (k: string, v: 0 | 1) => void;
  setNote: (n: number, text: string) => void;
  setVerb: (base: string, v: 0 | 1) => void;
  setExValue: (n: number, ei: number, ii: number, bi: number, value: string) => void;
  checkEx: (n: number, ei: number) => void;
  selfOk: (n: number, ei: number, ii: number) => void;
  resetEx: (n: number, ei: number) => void;
  resetAll: () => void;
};
/** Un contexte par cours : les deux fournisseurs peuvent être imbriqués sans se masquer. */
const contexts = {
  en: createContext<Ctx | null>(null),
  ln: createContext<Ctx | null>(null),
  es: createContext<Ctx | null>(null),
  ja: createContext<Ctx | null>(null),
  pl: createContext<Ctx | null>(null),
  sw: createContext<Ctx | null>(null),
  lr: createContext<Ctx | null>(null),
  ko: createContext<Ctx | null>(null),
  cr: createContext<Ctx | null>(null),
};

/** Progression d'un cours de langue, sauvegardée sur le téléphone sous `course.storageKey`. */
export function LangProgressProvider({ course, children }: { course: Course; children: ReactNode }) {
  const KEY = course.storageKey;
  const [state, setState] = useState<EnState>(empty);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v) setState({ ...empty, ...JSON.parse(v) });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, [KEY]);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, KEY]);

  const setCheck = useCallback((n: number, i: number, v: boolean) => {
    setState((s) => {
      const c = checksOf(s, n).slice();
      c[i] = v;
      return { ...s, checks: { ...s.checks, [n]: c } };
    });
  }, []);
  const setKnown = useCallback((k: string, v: 0 | 1) => {
    setState((s) => ({ ...s, known: { ...s.known, [k]: v } }));
  }, []);
  const setNote = useCallback((n: number, text: string) => {
    setState((s) => ({ ...s, notes: { ...s.notes, [n]: text } }));
  }, []);
  const setVerb = useCallback((base: string, v: 0 | 1) => {
    setState((s) => ({ ...s, verbs: { ...s.verbs, [base]: v } }));
  }, []);
  const setExValue = useCallback((n: number, ei: number, ii: number, bi: number, value: string) => {
    setState((s) => {
      const st = exOf(s, n, ei);
      const v = st.v.slice();
      const row = (v[ii] ?? []).slice();
      row[bi] = value;
      v[ii] = row;
      const sf = st.s.slice();
      sf[ii] = false;
      return withEx(s, n, ei, { ...st, v, s: sf });
    });
  }, []);
  const checkEx = useCallback(
    (n: number, ei: number) => {
      setState((s) => {
        const e = course.exercisesOf(n)[ei];
        const st = exOf(s, n, ei);
        const r = e.items.map((it, ii) => grade(it, st.v[ii] ?? [], st.s[ii], course.nz));
        return autoTick(withEx(s, n, ei, { ...st, r, done: true }), n, course);
      });
    },
    [course],
  );
  const selfOk = useCallback(
    (n: number, ei: number, ii: number) => {
      setState((s) => {
        const st = exOf(s, n, ei);
        const sf = st.s.slice();
        sf[ii] = true;
        const r = st.r.slice();
        r[ii] = true;
        return autoTick(withEx(s, n, ei, { ...st, s: sf, r }), n, course);
      });
    },
    [course],
  );
  const resetEx = useCallback((n: number, ei: number) => {
    setState((s) => {
      const wk = { ...(s.ex[n] ?? {}) };
      delete wk[ei];
      return { ...s, ex: { ...s.ex, [n]: wk } };
    });
  }, []);
  const resetAll = useCallback(() => setState(empty), []);

  const value = useMemo(
    () => ({ state, setCheck, setKnown, setNote, setVerb, setExValue, checkEx, selfOk, resetEx, resetAll }),
    [state, setCheck, setKnown, setNote, setVerb, setExValue, checkEx, selfOk, resetEx, resetAll],
  );
  const Ctx = contexts[course.id];
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Progression d'un cours donné (la page de choix lit les deux). */
export function useLangProgress(id: Course['id']) {
  const c = useContext(contexts[id]);
  if (!c) throw new Error('useLangProgress doit être utilisé dans LangProgressProvider');
  return c;
}

/** Progression du cours courant (voir useCourse). */
export function useEnProgress() {
  const c = useContext(contexts[useCourse().id]);
  if (!c) throw new Error('useEnProgress doit être utilisé dans LangProgressProvider');
  return c;
}
