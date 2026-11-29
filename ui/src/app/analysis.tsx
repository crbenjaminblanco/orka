import { ink } from '@/theme/ink';
import { translate , useI18n } from '@/i18n';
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
    { key: 'needs', label: translate('analysis.needs'), value: budget.needs, color: '', goal: translate('analysis.goal', { pct: RULE.needs }), rows: budget.expenses.filter((r) => r.prioridad !== 'want') },
    { key: 'wants', label: translate('analysis.wants'), value: budget.wants, color: '', goal: translate('analysis.goal', { pct: RULE.wants }), rows: budget.expenses.filter((r) => r.prioridad === 'want') },
    { key: 'debt', label: translate('analysis.debt'), value: budget.debt, color: '', goal: translate('analysis.debtGoal'), rows: budget.loans },
    { key: 'prop', label: translate('analysis.props'), value: Math.max(0, -budget.propertyNet), color: '', goal: translate('analysis.propsGoal'), rows: outRows.filter((r) => !!r.propiedad) },
    { key: 'free', label: translate('analysis.free'), value: Math.max(0, budget.free), color: '', goal: translate('analysis.goal', { pct: RULE.save }), rows: [] as typeof outRows },
  ].filter((p) => p.value > 0);
  const top = Math.max(1, ...raw.map((p) => p.value));
  // De mayor a menor: la dona arranca arriba con la parte más grande y la lista sigue el mismo orden.
  const parts = [...raw].sort((x, y) => y.value - x.value).map((p) => ({ ...p, color: ink(Number((0.22 + 0.78 * (p.value / top)).toFixed(2))) }));
  const focusPart = parts.find((p) => p.key === focus);

  const { expenses } = rowsOf(data);

  return (
    <Grid max={2}>
      <Reveal index={3}>
        <Panel>
          <SectionTitle title={<>{translate('analysis.splitA')}<Em glow="ocean">{translate('analysis.splitEm')}</Em>{translate('analysis.splitB')}</>} />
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
                    {translate('analysis.yourSalary')}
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
              onPress={() => (focus === p.key && p.rows.length ? show({ title: p.label, subtitle: translate('analysis.partSub', { pct: formatPercent((p.value / base) * 100), goal: p.goal }), rows: p.rows }) : setFocus(focus === p.key ? null : p.key))}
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
            <Stat label={translate('analysis.in')} onPress={() => show({ title: translate('analysis.in'), subtitle: translate('analysis.inSub'), rows: all.income, groups: ['account', 'category'] })}>
              <Amount amount={b.income} size="lg" />
            </Stat>
            {prev ? <Delta pct={pct(b.income, prev.income)} label={`vs ${prevLabel}`} goodWhenUp /> : null}
          </View>
          {trend ? <BarChart data={incomeSeries} format={(n) => fmt.compact(n)} /> : <Loading label={translate('analysis.loadingTrend')} />}
        </Panel>
      </Reveal>

      <Reveal index={1}>
        <Panel>
          <View style={{ gap: 4 }}>
            <Stat label={translate('analysis.outStat')} onPress={() => show({ title: translate('analysis.out'), subtitle: translate('analysis.outSub'), rows: outRows, groupBy: 'kind', groups: ['kind', 'account', 'category', 'priority'] })}>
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
          <SectionTitle title={translate('analysis.whereTitle')} />
          <Chips<Lens>
            options={[
              { value: 'category', label: translate('breakdown.category') },
              { value: 'account', label: translate('breakdown.account') },
              { value: 'priority', label: translate('breakdown.priority') },
              { value: 'group', label: translate('analysis.lensGroup') },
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
