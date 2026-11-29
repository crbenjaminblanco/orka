import { translate , useI18n } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { usePeriod } from '@/api/hooks';
import type { PeriodResponse } from '@/api/types';
import { Amount, useFmt } from '@/kit/Amount';
import { Ring, StackBar } from '@/kit/Charts';
import { MonthPill } from '@/kit/Items';
import { Reveal } from '@/kit/Reveal';
import { Stat } from '@/kit/Stat';
import { Tap } from '@/kit/Tap';
import { Glass, Panel } from '@/kit/Surfaces';
import { monthYear } from '@/lib/dates';
import { debtAvalanche, movementTitle, propertiesOf, rowsOf, type LoanRow, type PropertyPnl } from '@/lib/finance';
import { formatPercent, toCrc } from '@/lib/format';
import { useBreakdown } from '@/state/Breakdown';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { PeriodGate } from '@/ui/PeriodGate';
import { Screen } from '@/ui/Screen';
import { Empty } from '@/ui/StateView';
import { AppText } from '@/ui/Text';
import { Full, Grid } from '@/kit/Grid';

export default function Properties() {
  const { t } = useI18n();
  const { month } = useMonth();
  const query = usePeriod(month);
  return (
    <Screen title={t('invest.title')} header={<MonthPill />} refreshing={query.refreshing} onRefresh={query.refetch}>
      <PeriodGate query={query}>{(data) => <Body data={data} />}</PeriodGate>
    </Screen>
  );
}

function Body({ data }: { data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const properties = propertiesOf(data).filter((p) => p.income.length + p.costs.length + p.loans.length > 0);
  const net = properties.reduce((s, p) => s + p.net, 0);
  const topRate = debtAvalanche(rowsOf(data).loans as LoanRow[], data.fx?.venta)[0]?.rate;

  if (properties.length === 0) {
    return (
      <View style={{ gap: space.md }}>
        <AddProperty />
        <Empty icon="home-outline" title={t('invest.emptyTitle')} body={t('invest.emptyBody')} />
      </View>
    );
  }

  return (
    <Grid>
      <Full>
        <AddProperty />
      </Full>
      <Reveal index={0}>
        <Glass>
          <AppText variant="small" tone="muted">
            {net >= 0 ? t('invest.left') : t('invest.pocket')}
          </AppText>
          <Amount amount={Math.abs(net)} size="display" color={net >= 0 ? colors.income : colors.text} />
          <AppText variant="small" tone="muted">
            {net >= 0 ? t('invest.covered') : t('invest.already')}
          </AppText>
        </Glass>
      </Reveal>
      {properties.map((p, i) => (
        <Reveal key={p.id} index={i + 1}>
          <PropertyCard p={p} rate={data.fx?.venta} topRate={topRate} />
        </Reveal>
      ))}
    </Grid>
  );
}

function AddProperty() {
  const { t } = useI18n();
  return (
    <Tap onPress={() => router.push('/record/properties/new')} accessibilityLabel={t('record.propertyNew')}>
      <AppText variant="label">{t('record.add')} {t('record.propertyNew').toLowerCase()}</AppText>
    </Tap>
  );
}

function PropertyCard({ p, rate, topRate }: { p: PropertyPnl; rate?: number; topRate?: number }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const fmt = useFmt();
  const show = useBreakdown();
  const coverage = p.costTotal > 0 ? (p.incomeTotal / p.costTotal) * 100 : 0;
  const lines = [
    ...p.income.map((r) => ({ key: `i${r.index}`, label: t('invest.rent'), value: r.crc })),
    ...p.loans.map((r) => ({ key: `l${r.index}`, label: r.label || t('invest.mortgage'), value: -r.crc })),
    ...p.costs.map((r) => ({ key: `c${r.index}`, label: movementTitle(r), value: -r.crc })),
  ];
  const mortgage = p.loans[0] as LoanRow | undefined;

  return (
    <Panel style={{ gap: space.lg }}>
      {/* Encabezado tipo fila de iOS: ícono en círculo, nombre y, a la derecha, el resultado del mes. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={p.id.toLowerCase().includes('zarcero') ? 'leaf-outline' : 'business-outline'} size={20} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" numberOfLines={1}>
            {p.name}
          </AppText>
          <Tap onPress={() => router.push(`/record/properties/${p.id}`)} accessibilityLabel={t('record.save')}>
            <AppText variant="caption" tone="muted">{t('record.save')}</AppText>
          </Tap>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {p.incomeTotal > 0 ? t('invest.rentCovers', { pct: formatPercent(coverage) }) : t('invest.noRent')}
          </AppText>
        </View>
        <Stat
          label={t('invest.result')}
          onPress={() =>
            show({
              title: translate('invest.costsOf', { name: p.name }),
              subtitle: p.incomeTotal > 0 ? translate('invest.costsWithRent', { amount: fmt.compact(p.incomeTotal) }) : translate('invest.costsNoRent'),
              rows: [...p.loans, ...p.costs],
              groupBy: 'kind',
              groups: ['kind', 'category', 'account'],
            })
          }
          style={{ alignItems: 'flex-end' }}>
          <Amount amount={p.net} size="md" signed color={p.net >= 0 ? colors.income : colors.expense} />
        </Stat>
      </View>

      {p.incomeTotal > 0 && (
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.track }}>
          <View style={{ width: `${Math.min(100, coverage)}%`, height: 8, borderRadius: 4, backgroundColor: colors.income }} />
        </View>
      )}

      {/* Lista agrupada de iOS: filas de 44 pt con separadores finos dentro de una píldora clara. */}
      <View style={{ borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: space.md }}>
        {lines.map((l, i) => (
          <View
            key={l.key}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderTopWidth: i === 0 ? 0 : 0.5, borderTopColor: colors.hairline }}>
            <AppText variant="small" numberOfLines={1} style={{ flex: 1 }}>
              {l.label}
            </AppText>
            <AppText variant="small" tabular style={{ fontFamily: fontFamily.semibold, color: l.value >= 0 ? colors.income : colors.expense }}>
              {l.value >= 0 ? '+' : '−'}
              {fmt.money(Math.abs(l.value))}
            </AppText>
          </View>
        ))}
      </View>

      {mortgage && <Mortgage loan={mortgage} rate={rate} topRate={topRate} />}
    </Panel>
  );
}

function Mortgage({ loan, rate, topRate }: { loan: LoanRow; rate?: number; topRate?: number }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const interest = toCrc(loan.interes_cuota ?? 0, loan.tipo_moneda, rate);
  const capital = Math.max(0, loan.crc - interest);
  const done = loan.cuota_numero ?? 0;
  const total = loan.cuotas_totales ?? 1;
  const annual = loan.porcentaje_interes_anual ?? 0;

  return (
    <View style={{ gap: space.lg, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.glassBorder, padding: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Ring value={done / total} size={84} center={`${done}`} sub={translate('invest.ofTotal', { total })} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label">{translate('invest.mortgage')}</AppText>
          <AppText variant="caption" tone="muted">
            {translate('invest.rateWith', { rate: formatPercent(annual, 2), bank: loan.origen ?? loan.cuenta ?? '' })}
          </AppText>
          <AppText variant="small">{translate('invest.owe', { amount: fmt.compact(toCrc(loan.saldo_pendiente ?? 0, loan.tipo_moneda, rate)) })}</AppText>
          <AppText variant="caption" tone="muted">
            {translate('invest.endsOn', { date: monthYear(loan.fecha_fin) ?? '—' })}
          </AppText>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <StackBar
          parts={[
            { key: 'i', value: interest, color: colors.expense },
            { key: 'c', value: capital, color: colors.income },
          ]}
          height={10}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <AppText variant="caption" tone="expense">
            {translate('invest.interest', { amount: fmt.compact(interest) })}
          </AppText>
          <AppText variant="caption" tone="income">
            {translate('invest.capital', { amount: fmt.compact(capital) })}
          </AppText>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
        <Ionicons name="bulb-outline" size={16} color={colors.warning} style={{ marginTop: 2 }} />
        <AppText variant="small" tone="muted" numberOfLines={3} style={{ flex: 1 }}>
          {topRate && topRate > annual
            ? translate('invest.cheapest', { rate: formatPercent(annual, 2), top: formatPercent(topRate, 1) })
            : translate('invest.interestShare', { pct: formatPercent(loan.crc > 0 ? (interest / loan.crc) * 100 : 0) })}
        </AppText>
      </View>
    </View>
  );
}
