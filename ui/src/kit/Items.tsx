import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { translate } from '@/i18n';
import type { MonthKey } from '@/api/client';
import type { Loan } from '@/api/types';
import { categoryMeta } from '@/lib/categories';
import { monthLabel, monthShort, monthYear, shortDate } from '@/lib/dates';
import { isSettled, movementTitle, type Row } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { ProgressBar } from '@/ui/Data';
import { AppText } from '@/ui/Text';
import { useFmt } from './Amount';
import { Avatar, ListRow } from './Rows';
import { Tap } from './Tap';

function openDetail(row: Row, month: MonthKey) {
  router.push({
    pathname: '/movement/[kind]/[index]',
    params: { kind: row.kind, index: String(row.index), y: String(month.year), m: String(month.month) },
  });
}

/** Un gasto, cuota o ingreso: qué es, cuánto y si ya pasó (verde) o cuándo vence. */
export function MovementItem({ row, monthKey, onOpen }: { row: Row; monthKey?: MonthKey; onOpen?: () => void }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const current = useMonth().month;
  const income = row.kind === 'income';
  const settled = isSettled(row);
  const meta = categoryMeta(row.categoria);
  const sub = [meta.label, row.propiedad ? row.label : null, shortDate(row.fecha_pago)].filter(Boolean).join(' · ');
  return (
    <ListRow
      leading={<Avatar icon={meta.icon} />}
      title={movementTitle(row)}
      subtitle={sub}
      amount={`${income ? '+' : '−'}${fmt.money(row.monto, row.tipo_moneda)}`}
      amountColor={income ? colors.income : colors.text}
      status={translate(settled ? (income ? 'status.received' : 'status.paid') : income ? 'status.toReceive' : 'status.pending')}
      statusColor={settled ? colors.income : colors.subtle}
      statusIcon={settled ? 'checkmark-circle' : 'time-outline'}
      onPress={() => {
        openDetail(row, monthKey ?? current);
        onOpen?.();
      }}
    />
  );
}

type LoanRow = Row & Loan;

/** Un préstamo: cuota, estado, avance y lo que falta. */
export function LoanItem({ loan, balance, monthKey, first }: { loan: LoanRow; balance: number; monthKey?: MonthKey; first?: boolean }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const current = useMonth().month;
  const done = loan.cuota_numero ?? 0;
  const total = loan.cuotas_totales ?? 0;
  const settled = isSettled(loan);
  const rate = loan.porcentaje_interes_anual ? `${formatPercent(loan.porcentaje_interes_anual, 1)} anual` : 'Tasa 0';
  const end = monthYear(loan.fecha_fin);
  return (
    <Tap onPress={() => openDetail(loan, monthKey ?? current)} scale={0.985} accessibilityLabel={translate('loan.rowLabel', { title: movementTitle(loan), amount: fmt.money(loan.monto, loan.tipo_moneda), done, total })} style={{ paddingVertical: 11, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar icon={categoryMeta(loan.categoria).icon} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" numberOfLines={1}>
            {movementTitle(loan)}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {rate}
            {end ? translate('loan.until', { date: end }) : ''}
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <AppText variant="label" tabular>
            {fmt.money(loan.monto, loan.tipo_moneda)}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Ionicons name={first ? 'calendar-outline' : settled ? 'checkmark-circle' : 'time-outline'} size={11} color={first ? colors.debt : settled ? colors.income : colors.subtle} />
            <AppText variant="caption" style={{ color: first ? colors.debt : settled ? colors.income : colors.subtle, fontFamily: fontFamily.semibold }}>
              {translate(first ? 'loan.starts' : settled ? 'loan.paidOn' : 'loan.due', { date: shortDate(loan.fecha_pago) })}
            </AppText>
          </View>
        </View>
      </View>
      {total > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: 56 }}>
          <View style={{ flex: 1 }}>
            <ProgressBar value={(done / total) * 100} color={colors.text} height={4} />
          </View>
          <AppText variant="caption" tone="muted" tabular>
            {done}/{total} · debes {fmt.compact(balance)}
          </AppText>
        </View>
      )}
    </Tap>
  );
}

/** Selector de mes compacto: ‹ Noviembre 2026 › */
/** Selector de mes. `compact` abrevia el mes ("Dic 2026") para que quepa junto a un título. */
export function MonthPill({ compact }: { compact?: boolean } = {}) {
  const { colors } = useAppTheme();
  const { month, isCurrent, next, prev, reset } = useMonth();
  const name = compact ? `${monthShort(month).charAt(0).toUpperCase()}${monthShort(month).slice(1)} ${month.year}` : monthLabel(month);
  const arrow = (icon: 'chevron-back' | 'chevron-forward', onPress: () => void, label: string) => (
    <Tap onPress={onPress} accessibilityLabel={label} scale={0.9} hitSlop={6} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={16} color={colors.text} />
    </Tap>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 2, height: 38 }}>
      {arrow('chevron-back', prev, translate('month.prev'))}
      <Tap onPress={reset} disabled={false} accessibilityLabel={isCurrent ? monthLabel(month) : translate('month.labelBack', { month: monthLabel(month) })} scale={1}>
        <AppText variant="small" style={{ fontFamily: fontFamily.bold, paddingHorizontal: 4 }} accessibilityLiveRegion="polite">
          {name}
          {!isCurrent ? ' · hoy' : ''}
        </AppText>
      </Tap>
      {arrow('chevron-forward', next, translate('month.next'))}
    </View>
  );
}
