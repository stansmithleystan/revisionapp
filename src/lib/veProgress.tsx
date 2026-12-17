import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cardState, dayNum, emptyVe, today } from './ve';
import type { VeState } from './ve';

const KEY = 'rev5e-v1';

type Ctx = {
  state: VeState;
  /** Réponse sur une carte : monte d'une boîte si su, retombe en boîte 1 sinon. */
  markCard: (id: string, ok: boolean) => void;
  addXp: (n: number) => void;
  recordBest: (chapterId: string, pct: number) => void;
  toggleAll: () => void;
  reset: () => void;
};
const VeContext = createContext<Ctx | null>(null);

/** Met à jour la série de jours consécutifs. */
function tick(s: VeState): VeState {
  const t = today();
  if (s.day === t) return s;
  return { ...s, streak: s.day && dayNum(t) - dayNum(s.day) === 1 ? s.streak + 1 : 1, day: t };
}

export function VeProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<VeState>(emptyVe);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const parsed = v ? JSON.parse(v) : null;
        if (parsed?.c) setState({ ...emptyVe, ...parsed });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const markCard = useCallback((id: string, ok: boolean) => {
    setState((s) => {
      const cs = cardState(s, id);
      return tick({
        ...s,
        c: { ...s.c, [id]: { b: ok ? Math.min(5, cs.b + 1) : 1, d: today() } },
        xp: s.xp + (ok ? 10 : 2),
      });
    });
  }, []);
  const addXp = useCallback((n: number) => setState((s) => tick({ ...s, xp: s.xp + n })), []);
  const recordBest = useCallback((chapterId: string, pct: number) => {
    setState((s) => (pct <= (s.best[chapterId] ?? -1) ? s : { ...s, best: { ...s.best, [chapterId]: pct } }));
  }, []);
  const toggleAll = useCallback(() => setState((s) => ({ ...s, all: !s.all })), []);
  const reset = useCallback(() => setState(emptyVe), []);

  const value = useMemo(
    () => ({ state, markCard, addXp, recordBest, toggleAll, reset }),
    [state, markCard, addXp, recordBest, toggleAll, reset],
  );
  return <VeContext.Provider value={value}>{children}</VeContext.Provider>;
}

export function useVeProgress() {
  const c = useContext(VeContext);
  if (!c) throw new Error('useVeProgress doit être utilisé dans VeProgressProvider');
  return c;
}
