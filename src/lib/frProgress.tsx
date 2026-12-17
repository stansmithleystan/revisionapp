import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

const KEY = 'coursfr.v1';

type State = {
  /** Leçons ouvertes, par id. */
  read: Record<number, true>;
  /** Meilleur score (%) par série d'exercices. */
  best: Record<string, number>;
  /** Questions ratées, clé « série:index ». */
  wrong: Record<string, 1>;
  /** Meilleur score (%) par dictée. */
  dbest: Record<string, number>;
};
const empty: State = { read: {}, best: {}, wrong: {}, dbest: {} };

type Ctx = {
  state: State;
  ready: boolean;
  markRead: (id: number) => void;
  recordAnswer: (k: string, ok: boolean) => void;
  recordBest: (setId: string, pct: number) => void;
  recordDictee: (id: string, pct: number) => void;
};
const FrContext = createContext<Ctx | null>(null);

export function FrProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v) setState({ ...empty, ...JSON.parse(v) });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const markRead = useCallback((id: number) => {
    setState((s) => (s.read[id] ? s : { ...s, read: { ...s.read, [id]: true } }));
  }, []);
  const recordAnswer = useCallback((k: string, ok: boolean) => {
    setState((s) => {
      if (ok === !s.wrong[k]) return s;
      const wrong = { ...s.wrong };
      if (ok) delete wrong[k];
      else wrong[k] = 1;
      return { ...s, wrong };
    });
  }, []);
  const recordBest = useCallback((setId: string, pct: number) => {
    setState((s) => (pct <= (s.best[setId] ?? -1) ? s : { ...s, best: { ...s.best, [setId]: pct } }));
  }, []);
  const recordDictee = useCallback((id: string, pct: number) => {
    setState((s) => (pct <= (s.dbest[id] ?? -1) ? s : { ...s, dbest: { ...s.dbest, [id]: pct } }));
  }, []);

  const value = useMemo(
    () => ({ state, ready, markRead, recordAnswer, recordBest, recordDictee }),
    [state, ready, markRead, recordAnswer, recordBest, recordDictee],
  );
  return <FrContext.Provider value={value}>{children}</FrContext.Provider>;
}

export function useFrProgress() {
  const c = useContext(FrContext);
  if (!c) throw new Error('useFrProgress doit être utilisé dans FrProgressProvider');
  return c;
}
