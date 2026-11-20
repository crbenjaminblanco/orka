import type { MovementKind } from '@/api/types';
import type { ColorTokens } from './colors';

export type Tone = 'income' | 'expense' | 'debt';

export function toneOfKind(kind: MovementKind): Tone {
  return kind === 'income' ? 'income' : kind === 'loan' ? 'debt' : 'expense';
}

/** Color fuerte y fondo suave de un tono: un solo lugar para todo el app. */
export function toneColors(tone: Tone, colors: ColorTokens) {
  return {
    income: { color: colors.income, soft: colors.incomeSoft },
    expense: { color: colors.expense, soft: colors.expenseSoft },
    debt: { color: colors.debt, soft: colors.debtSoft },
  }[tone];
}
