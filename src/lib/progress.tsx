import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

const KEY = 'amf-rev-v1';

type State = {
  /** Parties lues, clé "theme:section". */
  read: Record<string, 1>;
  /** Meilleur score (%) au QCM de chaque thème. */
  best: Record<number, number>;
  /** Questions ratées, clé = id de question. */
  err: Record<string, 1>;
};
const empty: State = { read: {}, best: {}, err: {} };

type Ctx = {
  state: State;
  ready: boolean;
  toggleRead: (n: number, i: number) => void;
  recordAnswer: (id: string, ok: boolean) => void;
  recordBest: (n: number, pct: number) => void;
  reset: () => void;
};
const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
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

  const toggleRead = useCallback((n: number, i: number) => {
    setState((s) => {
      const read = { ...s.read };
      const k = `${n}:${i}`;
      if (read[k]) delete read[k];
      else read[k] = 1;
      return { ...s, read };
    });
  }, []);

  const recordAnswer = useCallback((id: string, ok: boolean) => {
    setState((s) => {
      if (ok === !s.err[id]) return s;
      const err = { ...s.err };
      if (ok) delete err[id];
      else err[id] = 1;
      return { ...s, err };
    });
  }, []);

  const recordBest = useCallback((n: number, pct: number) => {
    setState((s) => (pct <= (s.best[n] ?? -1) ? s : { ...s, best: { ...s.best, [n]: pct } }));
  }, []);

  const reset = useCallback(() => setState(empty), []);

  const value = useMemo(
    () => ({ state, ready, toggleRead, recordAnswer, recordBest, reset }),
    [state, ready, toggleRead, recordAnswer, recordBest, reset],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const c = useContext(ProgressContext);
  if (!c) throw new Error('useProgress doit être utilisé dans ProgressProvider');
  return c;
}
