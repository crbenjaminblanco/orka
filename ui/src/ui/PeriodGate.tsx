import type { ReactNode } from 'react';

import type { PeriodResponse } from '@/api/types';
import { ErrorState, Loading } from './StateView';

type Query = { data?: PeriodResponse; error?: Error; loading: boolean; refetch: () => void };

/** Carga y error de un mes en un solo lugar; el contenido solo se pinta con datos. */
export function PeriodGate({ query, children }: { query: Query; children: (data: PeriodResponse) => ReactNode }) {
  if (query.loading) return <Loading />;
  if (!query.data) return <ErrorState error={query.error} onRetry={query.refetch} />;
  return <>{children(query.data)}</>;
}
