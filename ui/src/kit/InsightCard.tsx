import { ink, fg, onFg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { MotiView } from 'moti';
import { useState } from 'react';

import { translate } from '@/i18n';
import { View } from 'react-native';

import type { Insight, InsightKind } from '@/lib/insights';
import { depth } from '@/theme/depth';
import { OnCard, useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { Row } from './Group';
import { Frost } from './Surfaces';
import { Tap } from './Tap';

type Colors = ReturnType<typeof useAppTheme>['colors'];

/** Cada tipo de consejo tiene su propio papel: así no se ven todos iguales. */
export function kindStyle(kind: InsightKind, c: Colors) {
  return {
    alert: { fg: c.expense, bg: c.expenseSoft, group: translate('insight.groupAlert') },
    tip: { fg: c.warning, bg: c.warningSoft, group: translate('insight.groupTip') },
    good: { fg: c.income, bg: c.incomeSoft, group: translate('insight.groupGood') },
    info: { fg: c.muted, bg: c.surface, group: translate('insight.groupInfo') },
  }[kind];
}

/**
 * Consejo de Orka en dos tiempos: a primera vista solo la idea (ícono y título);
 * al tocarlo se abre el porqué y la acción. Así una lista de consejos se lee en segundos.
 */
export function InsightCard({ insight, width }: { insight: Insight; width?: number }) {
  const { colors, name } = useAppTheme();
  const [open, setOpen] = useState(false);
  const k = kindStyle(insight.kind, colors);
  const action = insight.action;

  return (
    <View style={{ width, borderRadius: radius.card, ...depth(colors, name, 1) }}>
      <Frost radius={radius.card} />
      <OnCard>
      <Tap
        onPress={() => setOpen((o) => !o)}
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${k.group}: ${insight.title}. ${open ? translate('insight.hideWhy') : translate('insight.showWhy')}`}
        scale={0.99}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, minHeight: 64 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={insight.icon} size={18} color={k.fg} />
        </View>
        <AppText variant="label" style={{ flex: 1, fontSize: 16, lineHeight: 21 }}>
          {insight.title}
        </AppText>
        <MotiView animate={{ rotate: open ? '180deg' : '0deg' }} transition={{ type: 'timing', duration: 200 } as never}>
          <Ionicons name="chevron-down" size={18} color={colors.subtle} />
        </MotiView>
      </Tap>
      {open ? (
        <MotiView
          from={{ opacity: 0, translateY: -4 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 180 } as never}
          style={{ paddingHorizontal: space.lg, paddingBottom: space.lg, paddingLeft: space.lg + 36 + space.md, gap: space.md }}>
          <AppText variant="small" tone="muted">
            {insight.body}
          </AppText>
          {action ? (
            <Tap
              onPress={() => router.navigate(action.href)}
              accessibilityLabel={action.label}
              style={{
                alignSelf: 'flex-start',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                height: 40,
                paddingHorizontal: space.lg,
                borderRadius: radius.pill,
                backgroundColor: colors.surface,
                ...depth(colors, name, 1),
              }}>
              <AppText variant="small" style={{ fontFamily: fontFamily.semibold, color: colors.text }}>
                {action.label}
              </AppText>
              <Ionicons name="arrow-forward" size={14} color={colors.text} />
            </Tap>
          ) : null}
        </MotiView>
      ) : null}
      </OnCard>
    </View>
  );
}

/**
 * El mismo consejo como fila en píldora, para ir dentro de un `RowGroup` (como los grupos de ajustes
 * de la referencia). Se abre en su lugar para mostrar el porqué y la acción.
 */
export function InsightRow({ insight }: { insight: Insight }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  // Sobre vidrio translúcido: colores claros para el ícono de cada tipo y texto blanco.
  const k = kindStyle(insight.kind, colors);
  const action = insight.action;
  return (
    <Row
      icon={insight.icon}
      iconColor={k.fg}
      title={insight.title}
      onPress={() => setOpen((o) => !o)}
      accessibilityLabel={`${k.group}: ${insight.title}. ${open ? translate('insight.hideWhy') : translate('insight.showWhy')}`}
      right={
        <MotiView animate={{ rotate: open ? '180deg' : '0deg' }} transition={{ type: 'timing', duration: 200 } as never}>
          <Ionicons name="chevron-down" size={16} color={ink(0.85)} />
        </MotiView>
      }>
      {open ? (
        <View style={{ paddingHorizontal: space.md, paddingBottom: space.md, paddingLeft: space.md + 36 + space.md, gap: space.sm }}>
          <AppText variant="small" style={{ color: ink(0.9) }}>
            {insight.body}
          </AppText>
          {action ? (
            <Tap onPress={() => router.navigate(action.href)} accessibilityLabel={action.label} scale={0.96}>
              <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: fg() }}>
                <AppText variant="small" style={{ fontFamily: fontFamily.medium, color: onFg() }}>
                  {action.label}
                </AppText>
                <Ionicons name="arrow-forward" size={14} color={onFg()} />
              </View>
            </Tap>
          ) : null}
        </View>
      ) : null}
    </Row>
  );
}
