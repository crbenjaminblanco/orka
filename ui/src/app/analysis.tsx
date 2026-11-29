import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';

import { usePeriod, useTrend } from '@/api/hooks';
import type { PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { Chips, Delta } from '@/kit/Buttons';
import { BarChart, Donut, LineChart } from '@/kit/Charts';
import { MonthPill } from '@/kit/Items';
import { Reveal } from '@/kit/Reveal';
import { Stat } from '@/kit/Stat';
import { ShareList, type ShareLens } from '@/kit/ShareList';
import { Tap } from '@/kit/Tap';
import { Panel, SectionTitle } from '@/kit/Surfaces';
import { useI18n } from '@/i18n';
import { monthLabel, monthShort } from '@/lib/dates';
import { personalBudget, rowsOf, RULE } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { Loading } from '@/ui/StateView';
import { AppText, Em } from '@/ui/Text';
import { Full, Grid } from '@/kit/Grid';

type Lens = Exclude<ShareLens, 'kind'>;

export default function Analysis() {
  const { t } = useI18n();
  const { month } = useMonth();
  const query = usePeriod(month);
  const trend = useTrend(month, 6);
  return (
    <Screen title={t('analysis.title')} header={<MonthPill />} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} trend={trend.data} months={trend.months} />}</PeriodGate>
    </Screen>
  );
}

function Body({ data, trend, months }: { data: PeriodResponse; trend?: PeriodResponse[]; months: { year: number; month: number }[] }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const show = useBreakdown();
  const [lens, setLens] = useState<Lens>('category');
  const [focus, setFocus] = useState<string | null>(null);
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
  // Un solo color (blanco) para la dona: más intenso cuanto más pesa la parte. El nombre y el
  // monto de cada una van en la lista.
  const raw = [
    { key: 'needs', label: 'Necesidades', value: budget.needs, color: '', goal: `meta ${RULE.needs}%`, rows: budget.expenses.filter((r) => r.prioridad !== 'want') },
    { key: 'wants', label: 'Gustos', value: budget.wants, color: '', goal: `meta ${RULE.wants}%`, rows: budget.expenses.filter((r) => r.prioridad === 'want') },
    { key: 'debt', label: 'Cuotas', value: budget.debt, color: '', goal: 'ideal menos de 20%', rows: budget.loans },
    { key: 'prop', label: 'Propiedades', value: Math.max(0, -budget.propertyNet), color: '', goal: 'lo que pones tú', rows: outRows.filter((r) => !!r.propiedad) },
    { key: 'free', label: 'Libre', value: Math.max(0, budget.free), color: '', goal: `meta ${RULE.save}%`, rows: [] as typeof outRows },
  ].filter((p) => p.value > 0);
  const top = Math.max(1, ...raw.map((p) => p.value));
  // De mayor a menor: la dona arranca arriba con la parte más grande y la lista sigue el mismo orden.
  const parts = [...raw].sort((x, y) => y.value - x.value).map((p) => ({ ...p, color: `rgba(255,255,255,${(0.22 + 0.78 * (p.value / top)).toFixed(2)})` }));
  const focusPart = parts.find((p) => p.key === focus);

  const { expenses } = rowsOf(data);

  return (
    <Grid max={2}>
      <Reveal index={3}>
        <Panel>
          <SectionTitle title={<>Cómo se reparte tu <Em>salario</Em></>} />
          <Donut
            parts={parts}
            selected={focus}
            center={
              focusPart ? (
                <>
                  <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 }} tabular>
                    {formatPercent((focusPart.value / base) * 100)}
                  </AppText>
                  <AppText variant="small" tone="muted" numberOfLines={1}>
                    {focusPart.label}
                  </AppText>
                </>
              ) : (
                <>
                  <AppText variant="caption" tone="muted">
                    Tu salario
                  </AppText>
                  <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 }} tabular numberOfLines={1} adjustsFontSizeToFit>
                    {fmt.compact(budget.income)}
                  </AppText>
                </>
              )
            }
          />
          {parts.map((p) => (
            <Tap
              key={p.key}
              // Tocar una parte la resalta en la dona; un segundo toque abre sus pagos.
              onPress={() => (focus === p.key && p.rows.length ? show({ title: p.label, subtitle: `${formatPercent((p.value / base) * 100)} de tu salario (${p.goal}).`, rows: p.rows }) : setFocus(focus === p.key ? null : p.key))}
              accessibilityLabel={`${p.label}: ${formatPercent((p.value / base) * 100)}, ${fmt.compact(p.value)}`}
              accessibilityState={{ selected: focus === p.key }}
              scale={0.98}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, opacity: focus && focus !== p.key ? 0.55 : 1 }}>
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

      <Full>
      <Reveal index={4}>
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
          <Panel style={{ paddingVertical: space.sm }}>
            <ShareList key={lens} rows={expenses} lens={lens} />
          </Panel>
        </View>
      </Reveal>
      </Full>
    </Grid>
  );
}
