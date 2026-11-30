import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { MonthKey } from '@/api/client';
import { currentMonth, shiftMonth } from '@/lib/dates';

type MonthValue = {
  month: MonthKey;
  isCurrent: boolean;
  next: () => void;
  prev: () => void;
  reset: () => void;
  set: (month: MonthKey) => void;
};

const MonthContext = createContext<MonthValue | null>(null);

/** Mes que se está mirando, compartido por todas las pestañas. */
export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState<MonthKey>(currentMonth);

  const value = useMemo<MonthValue>(() => {
    const now = currentMonth();
    return {
      month,
      isCurrent: now.year === month.year && now.month === month.month,
      next: () => setMonth((m) => shiftMonth(m, 1)),
      prev: () => setMonth((m) => shiftMonth(m, -1)),
      reset: () => setMonth(currentMonth()),
      set: (next: MonthKey) => setMonth(next),
    };
  }, [month]);

  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>;
}

export function useMonth() {
  const value = useContext(MonthContext);
  if (!value) throw new Error('useMonth debe usarse dentro de MonthProvider');
  return value;
}
