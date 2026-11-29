import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { translate } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
import { Amount } from '@/kit/Amount';
import { Chips } from '@/kit/Buttons';
import { StackBar } from '@/kit/Charts';
import { SHARE_SHADES, ShareList, type ShareLens } from '@/kit/ShareList';
import { bankOf } from '@/lib/accounts';
import type { Row } from '@/lib/finance';
import { useAppTheme } from '@/theme/ThemeProvider';
import { layout, radius, space } from '@/theme/tokens';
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

const LABEL: Record<GroupBy, MessageKey> = { account: 'breakdown.account', category: 'breakdown.category', kind: 'breakdown.kind', priority: 'breakdown.priority' };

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
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const options = req.groups ?? ['account', 'category', 'kind'];
  const [group, setGroup] = useState<GroupBy>(req.groupBy ?? options[0]);
  const valueOf = useMemo(() => req.measure ?? ((r: Row) => r.crc), [req.measure]);

  const groups = useMemo(() => {
    const keyOf = (r: Row) =>
      group === 'account' ? bankOf(r.cuenta) : group === 'category' ? r.categoria || translate('common.other') : group === 'kind' ? r.kind : r.prioridad ?? 'other';
    const map = new Map<string, Row[]>();
    for (const r of req.rows) map.set(keyOf(r), [...(map.get(keyOf(r)) ?? []), r]);
    return [...map.entries()]
      .map(([key, rows]) => ({ key, rows: rows.sort((a, b) => valueOf(b) - valueOf(a)), total: rows.reduce((s, r) => s + valueOf(r), 0) }))
      .sort((a, b) => b.total - a.total);
  }, [req.rows, group, valueOf]);
  const total = groups.reduce((s, g) => s + g.total, 0);

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={translate('breakdown.close')} style={{ flex: 1, backgroundColor: colors.scrim }} />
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
            backgroundColor: colors.sheet,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            borderWidth: 0.5,
            borderColor: colors.hairline,
            overflow: 'hidden',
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
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={translate('common.close')} hitSlop={10} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
            <View style={{ gap: space.md }}>
              <Amount amount={total} size="lg" />
              <StackBar parts={groups.map((g, i) => ({ key: g.key, value: g.total, color: SHARE_SHADES[i % SHARE_SHADES.length] }))} height={14} />
              <AppText variant="caption" tone="muted">
                {translate(req.rows.length === 1 ? 'breakdown.summaryOne' : 'breakdown.summaryMany', { rows: req.rows.length, groups: groups.length === 1 ? translate('breakdown.groupOne') : translate('breakdown.groupMany', { count: groups.length }) })}
              </AppText>
            </View>

            {options.length > 1 && (
              <Chips<GroupBy> options={options.map((o) => ({ value: o, label: translate(LABEL[o]) }))} value={group} onChange={setGroup} />
            )}

            <View style={{ backgroundColor: colors.glass, borderRadius: radius.card, borderWidth: 0.5, borderColor: colors.hairline, paddingHorizontal: space.lg, paddingVertical: space.xs }}>
              <ShareList key={group} rows={req.rows} lens={group as ShareLens} measure={req.measure} />
            </View>
          </ScrollView>
        </View>
      </MotiView>
    </Modal>
  );
}
