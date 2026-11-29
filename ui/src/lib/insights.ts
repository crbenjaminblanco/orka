import type { Href } from 'expo-router';

import type { Loan, PeriodResponse } from '@/api/types';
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
      title: `Pagas ${formatCompact(interest)} en intereses este mes`,
      advice: `La plata que te sobre, abónala a ${movementTitle(top.loan)}. Es tu deuda más cara.`,
      body: `Cualquier extra, abónalo a ${movementTitle(top.loan)} (${formatPercent(top.rate, 1)} anual). Es tu deuda más cara: ahí cada colón ahorra más.`,
      action: { label: 'Ver deudas', href: '/accounts' },
      weight: 90,
    });
  }

  // 2. Carga de deuda sobre el salario.
  if (debtPct > 35) {
    out.push({
      id: 'debt-load',
      kind: 'alert',
      icon: 'alert-circle-outline',
      title: `Las cuotas se llevan el ${formatPercent(debtPct)} de tu salario`,
      advice: 'No abras otra cuota hasta que terminen las que ya pagas.',
      body: 'Lo sano es menos del 20%. Antes de sacar otro extrafinanciamiento, espera a que terminen los que tienes.',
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
      title: `El próximo mes pagas ${formatCompact(extra)} más`,
      advice: `Guarda ${formatCompact(extra)}: el mes que viene empiezan cuotas nuevas.`,
      body: `${starting.map((l) => movementTitle(l)).join(' y ')} cobran su primera cuota. Reserva ese monto desde ya.`,
      action: { label: 'Ver cuentas', href: '/accounts' },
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
      title: `Terminaste ${finishing.length} ${finishing.length === 1 ? 'préstamo' : 'préstamos'}`,
      advice: 'El dinero de los préstamos que terminan, mándalo a la deuda más cara.',
      body: `Desde el próximo mes te quedan libres ${formatCompact(freed)}. Si los mandas a la deuda más cara, sales antes de ella.`,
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
      title: `Tus propiedades te cuestan ${formatCompact(cost)} al mes`,
      advice: main.incomeTotal > 0 ? `El alquiler de ${main.name} no alcanza para pagarla.` : `${main.name} este mes la pagas toda de tu salario.`,
      body: main.incomeTotal > 0
        ? `El alquiler de ${main.name} cubre el ${formatPercent(coverage)} de sus costos. Subir el alquiler o bajar el condominio la equilibraría.`
        : `${main.name} no tiene ingresos este mes: todo sale de tu salario.`,
      action: { label: 'Ver inversiones', href: '/properties' },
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
      title: `Lo próximo grande: ${movementTitle(pending[0])}`,
      advice: `Deja apartado ${formatCompact(pending[0].crc)} para ${movementTitle(pending[0])}, el pago grande que sigue.`,
      body: `${formatCompact(pending[0].crc)} el ${shortDate(pending[0].fecha_pago)}. Te quedan ${pending.length} pagos por ${formatCompact(sum(pending))} este mes.`,
      weight: 50,
    });
  }

  // 7. Ahorro contra la meta.
  out.push(
    freePct >= RULE.save
      ? { id: 'save', kind: 'good', icon: 'leaf-outline', title: `Guardas el ${formatPercent(freePct)} de tu salario`, advice: 'Cuando entre el salario, pasa ese ahorro a otra cuenta.', body: 'Estás en la meta del 20%. Muévelo a una cuenta aparte apenas entre el salario.', weight: 40 }
      : budget.free < 0
        ? { id: 'save', kind: 'alert', icon: 'trending-down-outline', title: 'Este mes sale más de lo que entra', advice: 'Este mes sale más de lo que entra. Frena gastos hasta emparejarlo.', body: 'Frena los gustos y no sumes cuotas nuevas hasta cerrar el mes en positivo.', weight: 95 }
        : { id: 'save', kind: 'tip', icon: 'leaf-outline', title: `Te queda libre el ${formatPercent(freePct)}`, advice: 'El día que te paguen, aparta primero lo que quieras guardar.', body: `La meta es ${RULE.save}%. Apártalo el día de pago, antes de gastarlo.`, weight: 45 },
  );

  // 8. Dónde NO está el problema.
  const wantsPct = (budget.wants / income) * 100;
  if (wantsPct < 5 && debtPct > 30) {
    out.push({
      id: 'wants',
      kind: 'good',
      icon: 'happy-outline',
      title: `Tus gustos son solo el ${formatPercent(wantsPct)}`,
      advice: 'Recortar gustos cambia poco. Lo que pesa en tu mes son las cuotas.',
      body: 'Recortar suscripciones no cambia mucho. Lo que más mueve tu mes son las cuotas.',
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
          title: `Sale ${formatPercent(Math.abs(pct))} ${pct > 0 ? 'más' : 'menos'} que el mes pasado`,
          advice: pct > 0 ? 'Estás gastando más que el mes pasado. Revísalo antes de sumar algo.' : 'Estás gastando menos que el mes pasado. Mantén ese paso.',
          body: `${formatCompact(outNow)} contra ${formatCompact(outBefore)}.`,
          action: { label: 'Ver análisis', href: '/analysis' },
          weight: 35,
        });
      }
    }
  }

  return out.sort((a, b) => b.weight - a.weight);
}
