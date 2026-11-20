import { useMemo } from 'react';

import { shiftMonth } from '@/lib/dates';
import { api, type MonthKey } from './client';
import { useQuery } from './useQuery';

const monthId = (m: MonthKey) => `${m.year}-${m.month}`;

export function usePeriod(month: MonthKey) {
  return useQuery(`period:${monthId(month)}`, () => api.period(month));
}

/** Los últimos `count` meses hasta `month`, del más viejo al más nuevo. */
export function useTrend(month: MonthKey, count = 6) {
  const months = useMemo(
    () => Array.from({ length: count }, (_, i) => shiftMonth(month, i - count + 1)),
    [month, count],
  );
  const key = `trend:${monthId(month)}:${count}`;
  return {
    months,
    ...useQuery(key, () => Promise.all(months.map((m) => api.period(m)))),
  };
}

/** El mes anterior y el siguiente, para comparar y anticipar. */
export function useNeighbors(month: MonthKey) {
  const prev = usePeriod(shiftMonth(month, -1));
  const next = usePeriod(shiftMonth(month, 1));
  return { prev: prev.data, next: next.data };
}

export function useAccounts() {
  return useQuery('accounts', api.accounts);
}

export function useMe() {
  return useQuery('me', api.me);
}

export function useSalaryProfile() {
  return useQuery('salary:profile', api.salaryProfile);
}

export function useAiStatus() {
  return useQuery('ai:status', api.aiStatus);
}
