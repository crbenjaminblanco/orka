import { liquid } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { MotiView } from 'moti';
import { useEffect, useState } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { translate } from '@/i18n';
import type { MonthKey } from '@/api/client';
import type { Loan } from '@/api/types';
import { categoryMeta } from '@/lib/categories';
import { currentMonth, monthLabel, monthShort, monthYear, shiftMonth, shortDate, weekdayAndDay } from '@/lib/dates';
import { isSettled, movementTitle, type Row } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, layout, radius, space } from '@/theme/tokens';
import { ProgressBar } from '@/ui/Data';
import { AppText } from '@/ui/Text';
import { useFmt } from './Amount';
import { Avatar, ListRow } from './Rows';
import { Tap } from './Tap';

function openDetail(row: Row, month: MonthKey) {
  router.push({
    pathname: '/movement/[kind]/[index]',
    params: { kind: row.kind, index: String(row.index), ...(row.id ? { id: row.id } : {}), y: String(month.year), m: String(month.month) },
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
    // El que empieza el mes que viene sale de ese mes: se abre ahí para no caer en otro préstamo.
    <Tap onPress={() => openDetail(loan, monthKey ?? (first ? shiftMonth(current, 1) : current))} scale={0.985} accessibilityLabel={translate('loan.rowLabel', { title: movementTitle(loan), amount: fmt.money(loan.monto, loan.tipo_moneda), done, total })} style={{ paddingVertical: 11, gap: 8 }}>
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

/**
 * El mes que se está viendo. Sin flechas a la vista: al tocarlo se abre la hoja para cambiarlo.
 * `compact` abrevia ("Nov 2026"). `spread` deja el día debajo, alineado con el saludo.
 */
export function MonthPill({ compact, spread }: { compact?: boolean; spread?: boolean } = {}) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const { month, isCurrent, reset } = useMonth();
  const short = `${monthShort(month).charAt(0).toUpperCase()}${monthShort(month).slice(1)} ${month.year}`;
  const name = compact && !spread ? short : monthLabel(month);
  return (
    <>
      <View style={{ alignSelf: 'stretch', alignItems: 'flex-start' }}>
        <Tap
          onPress={() => setOpen(true)}
          accessibilityLabel={translate('month.change')}
          scale={1}
          style={spread ? undefined : { minHeight: 38, justifyContent: 'center' }}
        >
          {spread ? (
            <View style={{ alignItems: 'flex-start', gap: 1 }}>
              <AppText variant="small" style={{ fontFamily: fontFamily.bold }} accessibilityLiveRegion="polite">
                {name}
              </AppText>
              <AppText variant="caption" tone="muted">
                {translate('panel.today', { date: weekdayAndDay() })}
              </AppText>
            </View>
          ) : (
            <AppText variant="small" style={{ fontFamily: fontFamily.bold }} accessibilityLiveRegion="polite">
              {name}
            </AppText>
          )}
        </Tap>
        {spread && !isCurrent ? (
          <Tap onPress={reset} accessibilityLabel={translate('month.backToToday')} scale={1} style={{ minHeight: 32, justifyContent: 'center' }}>
            <AppText variant="caption" style={{ color: colors.ember, fontFamily: fontFamily.semibold }}>
              {translate('month.backToToday')}
            </AppText>
          </Tap>
        ) : null}
      </View>
      {open ? <MonthSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** Hoja para cambiar el mes: aquí viven las flechas y la cuadrícula del año. */
function MonthSheet({ onClose }: { onClose: () => void }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { month, isCurrent, next, prev, reset, set } = useMonth();
  const [year, setYear] = useState(month.year);
  const today = currentMonth();

  useEffect(() => {
    setYear(month.year);
  }, [month.year]);

  const arrow = (icon: 'chevron-back' | 'chevron-forward', onPress: () => void, label: string) => (
    <Tap onPress={onPress} accessibilityLabel={label} scale={0.9} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
      <Ionicons name={icon} size={18} color={colors.text} />
    </Tap>
  );

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={translate('common.close')} style={{ flex: 1, backgroundColor: colors.scrim }} />
      <MotiView
        from={{ translateY: 28 }}
        animate={{ translateY: 0 }}
        transition={{ type: 'timing', duration: 220 } as never}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' }}
      >
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: layout.appMax,
            ...liquid('strong'),
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            paddingBottom: insets.bottom + space.lg,
            maxHeight: height * 0.8,
          }}
        >
          <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.md }}>
            <AppText variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
              {translate('month.change')}
            </AppText>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={translate('common.close')} hitSlop={10} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingTop: space.sm }}>
            {arrow('chevron-back', prev, translate('month.prev'))}
            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <AppText variant="label" accessibilityLiveRegion="polite">
                {monthLabel(month)}
              </AppText>
              <AppText variant="caption" tone="muted">
                {translate('panel.today', { date: weekdayAndDay() })}
              </AppText>
            </View>
            {arrow('chevron-forward', next, translate('month.next'))}
          </View>

          {!isCurrent ? (
            <Tap
              onPress={() => {
                reset();
                onClose();
              }}
              accessibilityLabel={translate('month.backToToday')}
              style={{ alignSelf: 'center', marginTop: space.sm, minHeight: 36, justifyContent: 'center', paddingHorizontal: space.md }}
            >
              <AppText variant="small" style={{ color: colors.ember, fontFamily: fontFamily.semibold }}>
                {translate('month.backToToday')}
              </AppText>
            </Tap>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.lg }}>
            {arrow('chevron-back', () => setYear((y) => y - 1), translate('month.yearPrev'))}
            <AppText variant="label">{year}</AppText>
            {arrow('chevron-forward', () => setYear((y) => y + 1), translate('month.yearNext'))}
          </View>

          <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: 8 }}>
            {[0, 1, 2, 3].map((row) => (
              <View key={row} style={{ flexDirection: 'row', gap: 8 }}>
                {[1, 2, 3].map((col) => {
                  const m = row * 3 + col;
                  const active = month.year === year && month.month === m;
                  const isToday = today.year === year && today.month === m;
                  const label = monthShort({ year, month: m });
                  const cap = label.charAt(0).toUpperCase() + label.slice(1);
                  return (
                    <View key={m} style={{ flex: 1 }}>
                      <Tap
                        onPress={() => {
                          set({ year, month: m });
                          onClose();
                        }}
                        accessibilityLabel={`${cap} ${year}`}
                        accessibilityState={{ selected: active }}
                        style={{ width: '100%', minHeight: 44, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.text : colors.surface, borderWidth: !active && isToday ? 1 : 0, borderColor: colors.ember }}
                      >
                        <AppText variant="small" style={{ fontFamily: fontFamily.semibold, color: active ? colors.bg : colors.text, textTransform: 'capitalize' }}>
                          {cap}
                        </AppText>
                      </Tap>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </MotiView>
    </Modal>
  );
}
