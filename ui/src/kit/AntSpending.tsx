import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useState } from 'react';
import { View } from 'react-native';

import { translate } from '@/i18n';
import type { PeriodResponse } from '@/api/types';
import { categoryMeta } from '@/lib/categories';
import { movementTitle, smallSpending, type Row } from '@/lib/finance';
import { useBreakdown } from '@/state/Breakdown';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { AppText, Em } from '@/ui/Text';
import { useFmt } from './Amount';
import { FlowAmount } from './FlowAmount';
import { Panel } from './Surfaces';
import { Tap } from './Tap';

const SHOWN = 5;
const keyOf = (r: Row) => `${r.kind}-${r.index}-${r.categoria}-${movementTitle(r)}`;

/**
 * Suscripciones y gastos hormiga como simulador: tocas lo que dejarías y Orka suma
 * cuánto te ahorras al año. Los montos de cada fila ya vienen como equivalente mensual.
 */
export function AntSpending({ data }: { data: PeriodResponse }) {
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const show = useBreakdown();
  const small = smallSpending(data);
  const [cut, setCut] = useState<Set<string>>(() => new Set());

  if (!small.all.length) return null;

  // Suscripciones primero (ya vienen con los gustos arriba), luego las hormigas más grandes.
  const rows = [...small.subscriptions, ...small.ants.filter((r) => !small.subscriptions.includes(r)).sort((a, b) => b.crc - a.crc)].slice(0, SHOWN);
  const saved = rows.filter((r) => cut.has(keyOf(r))).reduce((s, r) => s + r.crc * 12, 0);
  const toggle = (k: string) =>
    setCut((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <Panel style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading" accessibilityRole="header">
            {translate('ant.titleA')}<Em>{translate('ant.titleEm')}</Em>
          </AppText>
          <AppText variant="caption" tone="muted">
            {translate('ant.counts', { subs: small.subscriptions.length, ants: small.ants.length })}
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="label" tabular style={{ color: colors.warning }}>
            {fmt.compact(small.yearly)}
          </AppText>
          <AppText variant="caption" tone="muted">
            {translate('ant.perYear')}
          </AppText>
        </View>
      </View>

      <AppText variant="small" tone="muted">
        {translate('ant.tapToSimulate')}
      </AppText>

      <View>
        {rows.map((r, i) => {
          const k = keyOf(r);
          const on = cut.has(k);
          const meta = categoryMeta(r.categoria);
          return (
            <Tap
              key={k}
              onPress={() => toggle(k)}
              accessibilityRole="checkbox"
              accessibilityState={{ selected: on }}
              accessibilityLabel={translate(on ? 'ant.rowMarked' : 'ant.rowTap', { title: movementTitle(r), amount: fmt.compact(r.crc) })}
              scale={0.98}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: 52,
                borderTopWidth: i === 0 ? 0 : 0.5,
                borderTopColor: colors.border,
              }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: on ? colors.incomeSoft : colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={meta.icon} size={16} color={on ? colors.income : colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="label" numberOfLines={1} style={{ textDecorationLine: on ? 'line-through' : 'none', color: on ? colors.muted : colors.text }}>
                  {movementTitle(r)}
                </AppText>
                <AppText variant="caption" tone="subtle" numberOfLines={1}>
                  {meta.label}
                </AppText>
              </View>
              <AppText variant="small" tabular style={{ color: on ? colors.muted : colors.text }}>
                {fmt.compact(r.crc)}/mes
              </AppText>
              <MotiView
                animate={{ scale: on ? 1 : 0.85, opacity: on ? 1 : 0.5 }}
                transition={{ type: 'timing', duration: 160 } as never}>
                <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? colors.income : colors.subtle} />
              </MotiView>
            </Tap>
          );
        })}
      </View>

      {saved > 0 ? (
        <View style={{ backgroundColor: colors.incomeSoft, borderRadius: 16, padding: space.lg, gap: 2 }}>
          <AppText variant="small" style={{ color: colors.income, fontFamily: fontFamily.bold }}>
            {translate('ant.saved')}
          </AppText>
          <FlowAmount amount={saved} size={30} color={colors.income} />
        </View>
      ) : null}

      <Tap
        onPress={() =>
          show({
            title: translate('ant.sheetTitle'),
            subtitle: translate('ant.sheetSub', { amount: fmt.compact(small.yearly) }),
            rows: small.all,
            groupBy: 'category',
            groups: ['category', 'account', 'priority'],
          })
        }
        accessibilityLabel={translate('ant.seeAllLabel', { count: small.all.length })}
        scale={0.97}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 32 }}>
        <AppText variant="small" tone="muted" style={{ fontFamily: fontFamily.medium }}>
          {translate('ant.seeAll', { count: small.all.length })}
        </AppText>
        <Ionicons name="chevron-forward" size={13} color={colors.muted} />
      </Tap>
    </Panel>
  );
}
