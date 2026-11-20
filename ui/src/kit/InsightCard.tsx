import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import type { Insight, InsightKind } from '@/lib/insights';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { Tap } from './Tap';

function kindColors(kind: InsightKind, c: ReturnType<typeof useAppTheme>['colors']) {
  return {
    alert: { fg: c.expense, bg: c.expenseSoft, label: 'Atención' },
    tip: { fg: c.debt, bg: c.debtSoft, label: 'Consejo' },
    good: { fg: c.income, bg: c.incomeSoft, label: 'Bien' },
    info: { fg: c.text, bg: c.surfaceAlt, label: 'Para saber' },
  }[kind];
}

/** Recomendación de Orka: qué pasa, por qué importa y qué hacer. */
export function InsightCard({ insight, width }: { insight: Insight; width?: number }) {
  const { colors } = useAppTheme();
  const k = kindColors(insight.kind, colors);
  const body = (
    <View style={{ width, backgroundColor: colors.surface, borderRadius: radius.card, padding: space.lg, gap: space.sm, minHeight: 168 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={insight.icon} size={16} color={k.fg} />
        </View>
        <AppText variant="caption" style={{ color: k.fg, fontFamily: fontFamily.bold }}>
          {k.label}
        </AppText>
      </View>
      <AppText variant="label" style={{ fontSize: 16, lineHeight: 21 }}>
        {insight.title}
      </AppText>
      <AppText variant="small" tone="muted" style={{ flex: 1 }}>
        {insight.body}
      </AppText>
      {insight.action ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <AppText variant="small" style={{ fontFamily: fontFamily.bold }}>
            {insight.action.label}
          </AppText>
          <Ionicons name="arrow-forward" size={14} color={colors.text} />
        </View>
      ) : null}
    </View>
  );
  if (!insight.action) return body;
  const href = insight.action.href;
  return (
    <Tap onPress={() => router.navigate(href)} accessibilityLabel={`${insight.title}. ${insight.action.label}`}>
      {body}
    </Tap>
  );
}
