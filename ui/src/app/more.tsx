import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useAiStatus, usePeriod } from '@/api/hooks';
import type { IconName } from '@/lib/categories';
import { longDate } from '@/lib/dates';
import { formatRate } from '@/lib/format';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme, type ThemePref } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { OrkaTile } from '@/ui/Brand';
import { Card } from '@/ui/Card';
import { Segmented } from '@/ui/Controls';
import { IconBadge, KeyValue, SectionHeader } from '@/ui/Data';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

export default function More() {
  const { colors, pref, setPref } = useAppTheme();
  const ai = useAiStatus();
  const { month } = useMonth();
  const { data } = usePeriod(month);

  return (
    <Screen back title="Más">
      <Card padded={false}>
        <LinkRow
          href="/salary"
          icon="briefcase-outline"
          title="Salario"
          body="Neto, quincenas, deducciones y aguinaldo"
          tint={colors.income}
          soft={colors.incomeSoft}
        />
        <View style={{ height: 1, backgroundColor: colors.border, marginLeft: 68 }} />
        <LinkRow
          href="/assistant"
          icon="sparkles-outline"
          title="Asistente"
          body={ai.data?.configured ? 'Pregúntale a Orka por tus números' : 'Recomendaciones de este mes'}
          tint={colors.primary}
          soft={colors.primarySoft}
        />
      </Card>

      <SectionHeader title="Apariencia" />
      <Segmented<ThemePref>
        options={[
          { value: 'system', label: 'Sistema' },
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Oscuro' },
        ]}
        value={pref}
        onChange={setPref}
      />

      {data?.fx && (
        <>
          <SectionHeader title="Tipo de cambio" />
          <Card>
            <KeyValue label="Compra" value={formatRate(data.fx.compra)} />
            <KeyValue label="Venta (se usa para convertir)" value={formatRate(data.fx.venta)} strong />
            <AppText variant="caption" tone="subtle" style={{ marginTop: space.xs }}>
              BCCR vía Hacienda · {longDate(data.fx.fecha)}
            </AppText>
          </Card>
        </>
      )}

      <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.xl, paddingBottom: space.lg }}>
        <OrkaTile size={44} />
        <AppText variant="caption" tone="subtle">
          Orka 1.0 · hecho en Costa Rica
        </AppText>
      </View>
    </Screen>
  );
}

function LinkRow({ href, icon, title, body, tint, soft }: { href: Href; icon: IconName; title: string; body: string; tint: string; soft: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, opacity: pressed ? 0.6 : 1 })}>
      <IconBadge icon={icon} color={tint} background={soft} />
      <View style={{ flex: 1 }}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="caption" tone="muted">
          {body}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
    </Pressable>
  );
}
