import type { Href } from 'expo-router';

import type { Loan, PeriodResponse } from '@/api/types';
import { translate } from '@/i18n';
import type { IconName } from './categories';
import { shortDate } from './dates';
import { debtAvalanche, isSettled, movementTitle, personalBudget, propertiesOf, rowsOf, RULE, startingNext, sum, type Row } from './finance';
import { formatCompact, formatPercent } from './format';

export type InsightKind = 'alert' | 'tip' | 'good' | 'info';

export type Insight = {
  id: string;
  kind: InsightKind;
  icon: IconName;
  title: string;
  body: string;
  /** Una frase, la que se dice en el inicio. El detalle queda en `body`. */
  advice: string;
  action?: { label: string; href: Href };
  /** Mayor = más importante (orden del carrusel). */
  weight: number;
};

type LoanRow = Row & Loan;

const done = (l: LoanRow) => !!l.cancelado || (l.saldo_pendiente ?? 0) <= 0.01 || (!!l.cuotas_totales && l.cuota_numero === l.cuotas_totales);

/**
 * Recomendaciones de asesor calculadas con tus datos del mes: qué te cuesta más,
 * qué cambia el próximo mes y qué hacer primero. Reglas transparentes, no adivinanzas.
 */
export function insightsFor(period: PeriodResponse, next?: PeriodResponse, prev?: PeriodResponse): Insight[] {
  const out: Insight[] = [];
  const rate = period.fx?.venta;
  const rows = rowsOf(period);
  const loans = rows.loans as LoanRow[];
  const budget = personalBudget(period);
  const income = Math.max(budget.income, 1);
  const debtPct = (budget.debt / income) * 100;
  const freePct = (budget.free / income) * 100;

  // 1. Intereses y la deuda más cara (método avalancha).
  const avalanche = debtAvalanche(loans, rate);
  const interest = avalanche.reduce((s, d) => s + d.interest, 0);
  if (avalanche[0] && interest > 0) {
    const top = avalanche[0];
    out.push({
      id: 'interest',
      kind: 'tip',
      icon: 'flame-outline',
      title: translate('insight.interestTitle', { amount: formatCompact(interest) }),
      advice: translate('insight.interestAdvice', { name: movementTitle(top.loan) }),
      body: translate('insight.interestBody', { name: movementTitle(top.loan), rate: formatPercent(top.rate, 1) }),
      action: { label: translate('insight.seeDebts'), href: '/accounts' },
      weight: 90,
    });
  }

  // 2. Carga de deuda sobre el salario.
  if (debtPct > 35) {
    out.push({
      id: 'debt-load',
      kind: 'alert',
      icon: 'alert-circle-outline',
      title: translate('insight.debtTitle', { pct: formatPercent(debtPct) }),
      advice: translate('insight.debtAdvice'),
      body: translate('insight.debtBody'),
      weight: 85,
    });
  }

  // 3. Préstamos nuevos que empiezan a cobrar el mes siguiente.
  const starting = startingNext(period, next);
  if (starting.length) {
    const extra = sum(starting);
    out.push({
      id: 'starting',
      kind: 'alert',
      icon: 'calendar-outline',
      title: translate('insight.startingTitle', { amount: formatCompact(extra) }),
      advice: translate('insight.startingAdvice', { amount: formatCompact(extra) }),
      body: translate('insight.startingBody', { names: starting.map((l) => movementTitle(l)).join(` ${translate('insight.and')} `) }),
      action: { label: translate('insight.seeAccounts'), href: '/accounts' },
      weight: 80,
    });
  }

  // 4. Préstamos que terminan: plata que se libera.
  const finishing = loans.filter(done);
  if (finishing.length) {
    const freed = sum(finishing);
    out.push({
      id: 'finishing',
      kind: 'good',
      icon: 'checkmark-circle-outline',
      title: translate('insight.finishedTitle', { count: String(finishing.length), loans: translate(finishing.length === 1 ? 'insight.loanOne' : 'insight.loanMany') }),
      advice: translate('insight.finishedAdvice'),
      body: translate('insight.finishedBody', { amount: formatCompact(freed) }),
      weight: 70,
    });
  }

  // 5. Propiedades que no se pagan solas.
  const props = propertiesOf(period).filter((p) => p.net < 0);
  if (props.length) {
    const cost = -props.reduce((s, p) => s + p.net, 0);
    const main = props.sort((a, b) => a.net - b.net)[0];
    const coverage = main.costTotal > 0 ? (main.incomeTotal / main.costTotal) * 100 : 0;
    out.push({
      id: 'property',
      kind: 'info',
      icon: 'business-outline',
      title: translate('insight.propertyTitle', { amount: formatCompact(cost) }),
      advice: main.incomeTotal > 0 ? translate('insight.propertyAdviceRent', { name: main.name }) : translate('insight.propertyAdviceNone', { name: main.name }),
      body: main.incomeTotal > 0
        ? translate('insight.propertyBodyRent', { name: main.name, pct: formatPercent(coverage) })
        : translate('insight.propertyBodyNone', { name: main.name }),
      action: { label: translate('insight.seeInvest'), href: '/properties' },
      weight: 60,
    });
  }

  // 6. El próximo pago grande.
  const pending = [...rows.expenses, ...loans].filter((r) => !isSettled(r)).sort((a, b) => b.crc - a.crc);
  if (pending[0]) {
    out.push({
      id: 'next-big',
      kind: 'info',
      icon: 'time-outline',
      title: translate('insight.nextTitle', { name: movementTitle(pending[0]) }),
      advice: translate('insight.nextAdvice', { amount: formatCompact(pending[0].crc), name: movementTitle(pending[0]) }),
      body: translate('insight.nextBody', { amount: formatCompact(pending[0].crc), date: shortDate(pending[0].fecha_pago), count: String(pending.length), total: formatCompact(sum(pending)) }),
      weight: 50,
    });
  }

  // 7. Ahorro contra la meta.
  out.push(
    freePct >= RULE.save
      ? { id: 'save', kind: 'good', icon: 'leaf-outline', title: translate('insight.saveTitle', { pct: formatPercent(freePct) }), advice: translate('insight.saveAdvice'), body: translate('insight.saveBody'), weight: 40 }
      : budget.free < 0
        ? { id: 'save', kind: 'alert', icon: 'trending-down-outline', title: translate('insight.overTitle'), advice: translate('insight.overAdvice'), body: translate('insight.overBody'), weight: 95 }
        : { id: 'save', kind: 'tip', icon: 'leaf-outline', title: translate('insight.freeTitle', { pct: formatPercent(freePct) }), advice: translate('insight.freeAdvice'), body: translate('insight.freeBody', { goal: String(RULE.save) }), weight: 45 },
  );

  // 8. Dónde NO está el problema.
  const wantsPct = (budget.wants / income) * 100;
  if (wantsPct < 5 && debtPct > 30) {
    out.push({
      id: 'wants',
      kind: 'good',
      icon: 'happy-outline',
      title: translate('insight.wantsTitle', { pct: formatPercent(wantsPct) }),
      advice: translate('insight.wantsAdvice'),
      body: translate('insight.wantsBody'),
      weight: 30,
    });
  }

  // 9. Comparación con el mes anterior.
  if (prev) {
    const now = period.balanceCombinedCrc.breakdown;
    const before = prev.balanceCombinedCrc.breakdown;
    const outNow = now.expense + now.loan;
    const outBefore = before.expense + before.loan;
    if (outBefore > 0) {
      const pct = ((outNow - outBefore) / outBefore) * 100;
      if (Math.abs(pct) >= 5) {
        out.push({
          id: 'trend',
          kind: pct > 0 ? 'info' : 'good',
          icon: pct > 0 ? 'arrow-up-outline' : 'arrow-down-outline',
      title: translate('insight.trendTitle', { pct: formatPercent(Math.abs(pct)), dir: translate(pct > 0 ? 'insight.more' : 'insight.less') }),
      advice: translate(pct > 0 ? 'insight.trendAdviceUp' : 'insight.trendAdviceDown'),
      body: translate('insight.trendBody', { now: formatCompact(outNow), before: formatCompact(outBefore) }),
      action: { label: translate('insight.seeAnalysis'), href: '/analysis' },
          weight: 35,
        });
      }
    }
  }

  return out.sort((a, b) => b.weight - a.weight);
}
