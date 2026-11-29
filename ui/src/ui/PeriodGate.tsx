import type { ReactNode } from 'react';

import type { PeriodResponse } from '@/api/types';
import { OnBg } from '@/theme/ThemeProvider';
import { ErrorState, Loading } from './StateView';

type Query = { data?: PeriodResponse; error?: Error; loading: boolean; refetch: () => void };

/** Carga y error de un mes en un solo lugar; el contenido solo se pinta con datos. */
export function PeriodGate({ query, children }: { query: Query; children: (data: PeriodResponse) => ReactNode }) {
  // Carga y error van directo sobre el fondo teal: en blanco.
  if (query.loading)
    return (
      <OnBg>
        <Loading />
      </OnBg>
    );
  if (!query.data)
    return (
      <OnBg>
        <ErrorState error={query.error} onRetry={query.refetch} />
      </OnBg>
    );
  return <>{children(query.data)}</>;
}
