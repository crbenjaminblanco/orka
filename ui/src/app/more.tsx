import { ink } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Alert, Platform, Pressable, View } from 'react-native';

import { useAiStatus, usePeriod } from '@/api/hooks';
import type { IconName } from '@/lib/categories';
import { useI18n } from '@/i18n';
import { longDate } from '@/lib/dates';
import { formatRate } from '@/lib/format';
import { AUTH_ENABLED, useAuth } from '@/state/Auth';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { OrkaTile } from '@/ui/Brand';
import { Card } from '@/ui/Card';
import { IconBadge, KeyValue, SectionHeader } from '@/ui/Data';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

export default function More() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const ai = useAiStatus();
  const { month } = useMonth();
  const { data } = usePeriod(month);
  const auth = useAuth();

  const confirmSignOut = () => {
    const go = () => {
      auth.signOut();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(t('account.signOutBody'))) go();
      return;
    }
    Alert.alert(t('account.signOutTitle'), t('account.signOutDetail'), [
      { text: t('account.cancel'), style: 'cancel' },
      { text: t('account.signOut'), style: 'destructive', onPress: go },
    ]);
  };

  return (
    <Screen back title={t('more.title')}>
      <Card padded={false}>
        <LinkRow
          href="/salary"
          icon="briefcase-outline"
          title={t('more.salary')}
          body={t('more.salaryBody')}
          tint={colors.income}
          soft={colors.incomeSoft}
        />
        <View style={{ height: 0.5, backgroundColor: colors.border, marginLeft: 68 }} />
        <LinkRow
          href="/assistant"
          icon="sparkles-outline"
          title={t('more.assistant')}
          body={ai.data?.configured ? t('more.assistantOn') : t('more.assistantOff')}
          tint={colors.primary}
          soft={colors.primarySoft}
        />
      </Card>

      {data?.fx && (
        <>
          <SectionHeader title={t('more.fx')} />
          <Card>
            <KeyValue label={t('more.buy')} value={formatRate(data.fx.compra)} />
            <KeyValue label={t('more.sell')} value={formatRate(data.fx.venta)} strong />
            <AppText variant="caption" tone="subtle" style={{ marginTop: space.xs }}>
              {t('more.fxSource', { date: longDate(data.fx.fecha) })}
            </AppText>
          </Card>
        </>
      )}

      {/* Tu cuenta: solo en la nube (con Cognito). En local no hay sesión que cerrar. */}
      {AUTH_ENABLED ? (
        <>
          <SectionHeader title={t('more.account')} />
          <Card padded={false}>
            <ActionRow icon="person-circle-outline" title={auth.email || t('more.account')} body={t('more.emailBody')} />
            <View style={{ height: 0.5, backgroundColor: colors.border, marginLeft: 68 }} />
            <ActionRow icon="log-out-outline" title={t('account.signOut')} onPress={confirmSignOut} danger />
          </Card>
        </>
      ) : null}

      <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.xl, paddingBottom: space.lg }}>
        <OrkaTile size={44} />
        <AppText variant="caption" style={{ color: ink(0.88) }}>
          {t('more.footer')}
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

/** Fila de acción de la cuenta (sin navegación). `danger` la pinta en naranja, como los negativos. */
function ActionRow({ icon, title, body, onPress, danger }: { icon: IconName; title: string; body?: string; onPress?: () => void; danger?: boolean }) {
  const { colors } = useAppTheme();
  const tint = danger ? colors.expense : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={body ? `${title}. ${body}` : title}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, minHeight: 56, opacity: pressed ? 0.6 : 1 })}>
      <IconBadge icon={icon} color={tint} background={colors.surfaceAlt} />
      <View style={{ flex: 1 }}>
        <AppText variant="label" numberOfLines={1} style={{ color: tint }}>
          {title}
        </AppText>
        {body ? (
          <AppText variant="caption" tone="muted">
            {body}
          </AppText>
        ) : null}
      </View>
      {onPress && !danger ? <Ionicons name="chevron-forward" size={18} color={colors.subtle} /> : null}
    </Pressable>
  );
}
