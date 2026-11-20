import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';

import { usePeriod, useTrend } from '@/api/hooks';
import type { PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { Chips, Delta } from '@/kit/Buttons';
import { BarChart, LineChart, StackBar } from '@/kit/Charts';
import { MonthPill } from '@/kit/Items';
import { Reveal } from '@/kit/Reveal';
import { Stat } from '@/kit/Stat';
import { Tap } from '@/kit/Tap';
import { Avatar } from '@/kit/Rows';
import { Panel, SectionTitle } from '@/kit/Surfaces';
import { bankColor, bankInitials, bankOf } from '@/lib/accounts';
import { categoryMeta } from '@/lib/categories';
import { monthLabel, monthShort } from '@/lib/dates';
import { byAccount, byCategory, byGroup, byPriority, personalBudget, rowsOf, RULE, type Slice } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { ProgressBar } from '@/ui/Data';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { Loading } from '@/ui/StateView';
import { AppText } from '@/ui/Text';

type Lens = 'category' | 'account' | 'priority' | 'group';

export default function Analysis() {
  const { month } = useMonth();
  const query = usePeriod(month);
  const trend = useTrend(month, 6);
  return (
    <Screen title="Análisis" header={<MonthPill />} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} trend={trend.data} months={trend.months} />}</PeriodGate>
    </Screen>
  );
}

function Body({ data, trend, months }: { data: PeriodResponse; trend?: PeriodResponse[]; months: { year: number; month: number }[] }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const show = useBreakdown();
  const [lens, setLens] = useState<Lens>('category');
  const all = rowsOf(data);
  const outRows = [...all.expenses, ...all.loans];
  const b = data.balanceCombinedCrc.breakdown;
  const out = b.expense + b.loan;
  const prev = trend?.[trend.length - 2]?.balanceCombinedCrc.breakdown;
  const prevLabel = months[months.length - 2] ? monthLabel(months[months.length - 2], false).toLowerCase() : '';
  const pct = (now: number, before?: number) => (before && before > 0 ? ((now - before) / before) * 100 : 0);

  const incomeSeries = (trend ?? []).map((p, i) => ({ key: `i${i}`, label: monthShort(months[i]), value: p.balanceCombinedCrc.breakdown.income }));
  const outSeries = (trend ?? []).map((p, i) => ({ key: `o${i}`, label: monthShort(months[i]), value: p.balanceCombinedCrc.breakdown.expense + p.balanceCombinedCrc.breakdown.loan }));

  const budget = personalBudget(data);
  const base = Math.max(budget.income, 1);
  const parts = [
    { key: 'needs', label: 'Necesidades', value: budget.needs, color: colors.text, goal: `meta ${RULE.needs}%`, rows: budget.expenses.filter((r) => r.prioridad !== 'want') },
    { key: 'wants', label: 'Gustos', value: budget.wants, color: colors.warning, goal: `meta ${RULE.wants}%`, rows: budget.expenses.filter((r) => r.prioridad === 'want') },
    { key: 'debt', label: 'Cuotas', value: budget.debt, color: colors.debt, goal: 'ideal menos de 20%', rows: budget.loans },
    { key: 'prop', label: 'Propiedades', value: Math.max(0, -budget.propertyNet), color: colors.subtle, goal: 'lo que pones tú', rows: outRows.filter((r) => !!r.propiedad) },
    { key: 'free', label: 'Libre', value: Math.max(0, budget.free), color: colors.income, goal: `meta ${RULE.save}%`, rows: [] as typeof outRows },
  ].filter((p) => p.value > 0);

  const { expenses } = rowsOf(data);
  const slices: Slice[] = { category: byCategory, account: byAccount, priority: byPriority, group: byGroup }[lens](expenses);
  const totalExp = slices.reduce((s, x) => s + x.value, 0);
  const max = slices[0]?.value ?? 1;
  const sliceKey = (r: (typeof expenses)[number]) =>
    lens === 'category' ? r.categoria || 'Otros' : lens === 'account' ? bankOf(r.cuenta) : lens === 'priority' ? r.prioridad ?? 'other' : r.label || 'Personal';

  return (
    <>
      <Reveal index={0}>
        <Panel>
          <View style={{ gap: 4 }}>
            <Stat label="Lo que entra" onPress={() => show({ title: 'Lo que entra', subtitle: 'Salario y alquileres del mes.', rows: all.income, groups: ['account', 'category'] })}>
              <Amount amount={b.income} size="lg" />
            </Stat>
            {prev ? <Delta pct={pct(b.income, prev.income)} label={`vs ${prevLabel}`} goodWhenUp /> : null}
          </View>
          {trend ? <BarChart data={incomeSeries} format={(n) => fmt.compact(n)} /> : <Loading label="Armando tus últimos meses…" />}
        </Panel>
      </Reveal>

      <Reveal index={1}>
        <Panel>
          <View style={{ gap: 4 }}>
            <Stat label="Lo que sale (gastos y cuotas)" onPress={() => show({ title: 'Lo que sale', subtitle: 'Gastos y cuotas del mes.', rows: outRows, groupBy: 'kind', groups: ['kind', 'account', 'category', 'priority'] })}>
              <Amount amount={-out} size="lg" />
            </Stat>
            {prev ? <Delta pct={pct(out, prev.expense + prev.loan)} label={`vs ${prevLabel}`} /> : null}
          </View>
          {trend ? <LineChart data={outSeries} format={(n) => fmt.compact(n)} /> : null}
        </Panel>
      </Reveal>

      <Reveal index={2}>
        <Panel>
          <SectionTitle title="Cómo se reparte tu salario" />
          <StackBar parts={parts} />
          {parts.map((p) => (
            <Tap
              key={p.key}
              disabled={p.rows.length === 0}
              onPress={() => show({ title: p.label, subtitle: `${formatPercent((p.value / base) * 100)} de tu salario (${p.goal}).`, rows: p.rows })}
              accessibilityLabel={`${p.label}: ${fmt.compact(p.value)}. Ver distribución`}
              scale={0.98}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, opacity: 1 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: p.color }} />
              <View style={{ flex: 1 }}>
                <AppText variant="small">{p.label}</AppText>
                <AppText variant="caption" tone="subtle">
                  {p.goal}
                </AppText>
              </View>
              <AppText variant="small" tone="muted" tabular>
                {formatPercent((p.value / base) * 100)}
              </AppText>
              <AppText variant="label" tabular style={{ minWidth: 90, textAlign: 'right' }}>
                {fmt.compact(p.value)}
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={p.rows.length ? colors.subtle : 'transparent'} />
            </Tap>
          ))}
        </Panel>
      </Reveal>

      <Reveal index={3}>
        <View style={{ gap: space.md }}>
          <SectionTitle title="En qué se va" />
          <Chips<Lens>
            options={[
              { value: 'category', label: 'Categoría' },
              { value: 'account', label: 'Cuenta' },
              { value: 'priority', label: 'Prioridad' },
              { value: 'group', label: 'Grupo' },
            ]}
            value={lens}
            onChange={setLens}
          />
          <Panel style={{ gap: 0 }}>
            {slices.map((s, i) => {
              const leading =
                lens === 'account' ? (
                  <Avatar initials={bankInitials(s.key)} color={bankColor(bankOf(s.key))} size={40} />
                ) : (
                  <Avatar icon={lens === 'category' ? categoryMeta(s.key).icon : lens === 'priority' ? 'flag-outline' : 'people-outline'} size={40} />
                );
              return (
                <Tap
                  key={s.key}
                  onPress={() => show({ title: s.label, subtitle: `${formatPercent(totalExp ? (s.value / totalExp) * 100 : 0)} de tus gastos del mes.`, rows: expenses.filter((r) => sliceKey(r) === s.key), groups: ['account', 'category', 'priority'] })}
                  accessibilityLabel={`${s.label}: ${fmt.compact(s.value)}. Ver pagos`}
                  scale={0.985}
                  style={{ paddingVertical: 10, gap: 8, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    {leading}
                    <View style={{ flex: 1 }}>
                      <AppText variant="label" numberOfLines={1}>
                        {s.label}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {s.count} {s.count === 1 ? 'pago' : 'pagos'} · {formatPercent(totalExp ? (s.value / totalExp) * 100 : 0)}
                      </AppText>
                    </View>
                    <AppText variant="label" tabular>
                      {fmt.compact(s.value)}
                    </AppText>
                  </View>
                  <View style={{ paddingLeft: 52 }}>
                    <ProgressBar value={(s.value / max) * 100} color={colors.text} height={4} />
                  </View>
                </Tap>
              );
            })}
          </Panel>
        </View>
      </Reveal>
    </>
  );
}
