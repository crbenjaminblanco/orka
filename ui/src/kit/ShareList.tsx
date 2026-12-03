import { fg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { MonthKey } from '@/api/client';
import { translate } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
import { useFmt } from '@/kit/Amount';
import { Avatar } from '@/kit/Rows';
import { Tap } from '@/kit/Tap';
import { bankColor, bankInitials, bankLabel, bankOf } from '@/lib/accounts';
import { categoryMeta, type IconName } from '@/lib/categories';
import { shortDate } from '@/lib/dates';
import { movementTitle, type Row } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

export type ShareLens = 'category' | 'account' | 'priority' | 'kind' | 'group';

/** Del más oscuro al más claro, en el orden de la lista. */
/** Categorías en orden fijo: tonos claros que se leen sobre el teal (sin morados ni verdes oscuros); van con nombre y monto al lado. */
/** Colores de cada grupo; el primero es la tinta del tema (se calcula al pintar). */
export const shareShade = (i: number) => [fg(), '#7C8CFF', '#3DDC97', '#FF66F4', '#2483FF', '#FFD166', '#B49BFF'][i % 7];

const PRIORITY_KEY: Record<string, MessageKey> = {
  must: 'priority.must',
  need: 'priority.need',
  want: 'priority.want',
  other: 'priority.other',
};

const KIND: Record<string, { label: MessageKey; icon: IconName }> = {
  expense: { label: 'kind.expense', icon: 'receipt-outline' },
  loan: { label: 'kind.loan', icon: 'card-outline' },
  income: { label: 'kind.income', icon: 'cash-outline' },
};

function keyOf(row: Row, lens: ShareLens) {
  if (lens === 'account') return bankOf(row.cuenta);
  if (lens === 'kind') return row.kind;
  if (lens === 'priority') return row.prioridad ?? 'other';
  if (lens === 'group') return row.label || 'Personal';
  return row.categoria || 'Otros';
}

function labelOf(key: string, lens: ShareLens) {
  if (lens === 'account') return bankLabel(key);
  if (lens === 'kind') return KIND[key] ? translate(KIND[key].label) : key;
  if (lens === 'priority') return PRIORITY_KEY[key] ? translate(PRIORITY_KEY[key]) : key;
  if (lens === 'group') return key === 'Personal' ? translate('group.personal') : key;
  return categoryMeta(key).label;
}

function iconOf(key: string, lens: ShareLens): IconName {
  if (lens === 'kind') return KIND[key]?.icon ?? 'ellipse-outline';
  if (lens === 'priority') return 'flag-outline';
  if (lens === 'group') return 'people-outline';
  return categoryMeta(key).icon;
}

/** Lo que explica el pago: la nota, y si no hay, la cuenta y la fecha. */
function descriptionOf(row: Row) {
  const note = row.nota?.trim();
  const title = movementTitle(row);
  if (note && note !== title) return note;
  return [row.cuenta, shortDate(row.fecha_pago)].filter(Boolean).join(' · ');
}

function openMovement(row: Row, month: MonthKey) {
  router.push({
    pathname: '/movement/[kind]/[index]',
    params: { kind: row.kind, index: String(row.index), ...(row.id ? { id: row.id } : {}), y: String(month.year), m: String(month.month) },
  });
}

/** Lista de partes: barra de color, ícono, cuántos pagos, monto, porcentaje. Al tocarla se abre la nota de cada pago. */
export function ShareList({ rows, lens, measure }: { rows: Row[]; lens: ShareLens; measure?: (row: Row) => number }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const month = useMonth().month;
  const [openKey, setOpenKey] = useState<string | null>(null);

  const amountOf = measure ?? ((row: Row) => row.crc);
  const map = new Map<string, Row[]>();
  for (const row of rows) {
    const key = keyOf(row, lens);
    map.set(key, [...(map.get(key) ?? []), row]);
  }
  const groups = [...map.entries()]
    .map(([key, items]) => ({
      key,
      items: [...items].sort((a, b) => amountOf(b) - amountOf(a)),
      total: items.reduce((sum, row) => sum + amountOf(row), 0),
    }))
    .sort((a, b) => b.total - a.total);
  const total = groups.reduce((sum, group) => sum + group.total, 0);

  return (
    <View>
      {groups.map((group, index) => {
        const expanded = openKey === group.key;
        const share = total ? (group.total / total) * 100 : 0;
        const label = labelOf(group.key, lens);
        const payments = group.items.length === 1 ? translate('share.payOne') : translate('share.payMany', { count: group.items.length });
        return (
          <View key={group.key} style={{ borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border }}>
            <Tap
              onPress={() => setOpenKey(expanded ? null : group.key)}
              scale={1}
              accessibilityState={{ expanded }}
              accessibilityLabel={translate(expanded ? 'share.rowHide' : 'share.rowShow', { label, amount: fmt.compact(group.total), pct: formatPercent(share, 1) })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 14 }}>
              {lens === 'account' ? (
                <Avatar initials={bankInitials(group.key)} color={bankColor(group.key)} size={40} />
              ) : (
                <Avatar icon={iconOf(group.key, lens)} tint={shareShade(index)} size={40} />
              )}
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" numberOfLines={1}>
                  {label}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {payments}
                </AppText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <AppText variant="label" tabular>
                  {fmt.compact(group.total)}
                </AppText>
                <AppText variant="caption" style={{ fontFamily: fontFamily.bold, color: colors.muted }}>
                  {formatPercent(share, 1)}
                </AppText>
              </View>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.subtle} />
            </Tap>
            {expanded ? (
              <View style={{ paddingLeft: 56, paddingBottom: space.sm, gap: 2 }}>
                {group.items.map((row) => (
                  <Tap
                    key={`${row.kind}-${row.index}`}
                    onPress={() => openMovement(row, month)}
                    scale={1}
                    accessibilityLabel={`${movementTitle(row)}. ${descriptionOf(row)}`}
                    style={{ paddingVertical: 8, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
                      <AppText variant="small" style={{ flex: 1, fontFamily: fontFamily.semibold }} numberOfLines={1}>
                        {movementTitle(row)}
                      </AppText>
                      <AppText variant="caption" tabular tone="muted">
                        {measure ? fmt.compact(amountOf(row)) : fmt.money(row.monto, row.tipo_moneda)}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="muted">
                      {descriptionOf(row)}
                    </AppText>
                  </Tap>
                ))}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
