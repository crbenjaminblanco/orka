import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Amount, useFmt } from '@/kit/Amount';
import { Chips } from '@/kit/Buttons';
import { StackBar } from '@/kit/Charts';
import { MovementItem } from '@/kit/Items';
import { Avatar } from '@/kit/Rows';
import { bankColor, bankInitials, bankLabel, bankOf } from '@/lib/accounts';
import { categoryMeta, type IconName } from '@/lib/categories';
import type { Row } from '@/lib/finance';
import { formatPercent } from '@/lib/format';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, layout, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

export type GroupBy = 'account' | 'category' | 'kind' | 'priority';

export type BreakdownRequest = {
  title: string;
  /** Explicación corta de qué suma este total. */
  subtitle?: string;
  rows: Row[];
  /** Valor de cada fila (por defecto, su monto del mes en colones). */
  measure?: (row: Row) => number;
  groupBy?: GroupBy;
  groups?: GroupBy[];
};

const Ctx = createContext<(req: BreakdownRequest) => void>(() => {});

/** Abre la hoja de distribución de un total: `const show = useBreakdown(); show({ title, rows })`. */
export const useBreakdown = () => useContext(Ctx);

const LABEL: Record<GroupBy, string> = { account: 'Cuenta', category: 'Categoría', kind: 'Tipo', priority: 'Prioridad' };
const KIND: Record<string, { label: string; icon: IconName }> = {
  expense: { label: 'Gastos', icon: 'receipt-outline' },
  loan: { label: 'Cuotas de préstamos', icon: 'card-outline' },
  income: { label: 'Ingresos', icon: 'cash-outline' },
};
const PRIORITY: Record<string, string> = { must: 'Imprescindible', need: 'Necesario', want: 'Gusto', other: 'Sin prioridad' };

/** Paleta de las partes de la barra: del más oscuro al más claro, más el teal de la marca. */
const SHADES = ['#0E1116', '#3B4250', '#6D5BD0', '#0E8C7E', '#A0A7B1', '#C2710C', '#E5484D', '#D7DCE1'];

export function BreakdownProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<BreakdownRequest | null>(null);
  const open = useCallback((r: BreakdownRequest) => setReq(r), []);
  return (
    <Ctx.Provider value={open}>
      {children}
      {req ? <BreakdownSheet req={req} onClose={() => setReq(null)} /> : null}
    </Ctx.Provider>
  );
}

function BreakdownSheet({ req, onClose }: { req: BreakdownRequest; onClose: () => void }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const options = req.groups ?? ['account', 'category', 'kind'];
  const [group, setGroup] = useState<GroupBy>(req.groupBy ?? options[0]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const valueOf = useMemo(() => req.measure ?? ((r: Row) => r.crc), [req.measure]);

  const groups = useMemo(() => {
    const keyOf = (r: Row) =>
      group === 'account' ? bankOf(r.cuenta) : group === 'category' ? r.categoria || 'Otros' : group === 'kind' ? r.kind : r.prioridad ?? 'other';
    const map = new Map<string, Row[]>();
    for (const r of req.rows) map.set(keyOf(r), [...(map.get(keyOf(r)) ?? []), r]);
    return [...map.entries()]
      .map(([key, rows]) => ({ key, rows: rows.sort((a, b) => valueOf(b) - valueOf(a)), total: rows.reduce((s, r) => s + valueOf(r), 0) }))
      .sort((a, b) => b.total - a.total);
  }, [req.rows, group, valueOf]);
  const total = groups.reduce((s, g) => s + g.total, 0);

  const meta = (key: string) => {
    if (group === 'account') return { label: bankLabel(key), lead: <Avatar initials={bankInitials(key)} color={bankColor(key)} size={36} /> };
    if (group === 'category') return { label: categoryMeta(key).label, lead: <Avatar icon={categoryMeta(key).icon} size={36} /> };
    if (group === 'kind') return { label: KIND[key]?.label ?? key, lead: <Avatar icon={KIND[key]?.icon ?? 'ellipse-outline'} size={36} /> };
    return { label: PRIORITY[key] ?? key, lead: <Avatar icon="flag-outline" size={36} /> };
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar distribución" style={{ flex: 1, backgroundColor: colors.scrim }} />
      <MotiView
        from={{ translateY: 40 }}
        animate={{ translateY: 0 }}
        transition={{ type: 'timing', duration: 260 } as never}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: height * 0.86,
          alignItems: 'center',
        }}>
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: layout.appMax,
            backgroundColor: colors.bg,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            paddingBottom: insets.bottom + space.md,
            maxHeight: height * 0.86,
          }}>
          <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10 }} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md }}>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="heading" accessibilityRole="header">
                {req.title}
              </AppText>
              {req.subtitle ? (
                <AppText variant="small" tone="muted">
                  {req.subtitle}
                </AppText>
              ) : null}
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={10} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
            <View style={{ gap: space.md }}>
              <Amount amount={total} size="lg" />
              <StackBar parts={groups.map((g, i) => ({ key: g.key, value: g.total, color: SHADES[i % SHADES.length] }))} height={14} />
              <AppText variant="caption" tone="muted">
                {req.rows.length} {req.rows.length === 1 ? 'movimiento' : 'movimientos'} en {groups.length} {groups.length === 1 ? 'grupo' : 'grupos'}
              </AppText>
            </View>

            {options.length > 1 && (
              <Chips<GroupBy> options={options.map((o) => ({ value: o, label: LABEL[o] }))} value={group} onChange={(g) => { setGroup(g); setOpenKey(null); }} />
            )}

            <View style={{ backgroundColor: colors.surface, borderRadius: radius.card, paddingHorizontal: space.lg, paddingVertical: space.xs }}>
              {groups.map((g, i) => {
                const m = meta(g.key);
                const expanded = openKey === g.key;
                const share = total ? (g.total / total) * 100 : 0;
                return (
                  <View key={g.key} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
                    <Pressable
                      onPress={() => setOpenKey(expanded ? null : g.key)}
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      accessibilityLabel={`${m.label}: ${fmt.money(g.total)}, ${formatPercent(share)}`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
                      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: SHADES[i % SHADES.length] }} />
                      {m.lead}
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="label" numberOfLines={1}>
                          {m.label}
                        </AppText>
                        <AppText variant="caption" tone="muted">
                          {g.rows.length} {g.rows.length === 1 ? 'pago' : 'pagos'}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText variant="label" tabular>
                          {fmt.compact(g.total)}
                        </AppText>
                        <AppText variant="caption" style={{ fontFamily: fontFamily.bold, color: colors.muted }}>
                          {formatPercent(share, 1)}
                        </AppText>
                      </View>
                      <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.subtle} />
                    </Pressable>
                    {expanded && (
                      <View style={{ paddingLeft: space.lg, paddingBottom: space.sm }}>
                        {g.rows.map((r, j) => (
                          <View key={`${r.kind}-${r.index}`} style={{ borderTopWidth: j === 0 ? 0 : 1, borderTopColor: colors.border }}>
                            <MovementItem row={r} onOpen={onClose} />
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </MotiView>
    </Modal>
  );
}
