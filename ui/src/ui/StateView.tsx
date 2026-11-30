import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useI18n } from '@/i18n';
import type { IconName } from '@/lib/categories';
import { useAppTheme } from '@/theme/ThemeProvider';
import { cta, space } from '@/theme/tokens';
import { AppText } from './Text';

export function Loading({ label }: { label?: string }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  return (
    <View style={{ paddingVertical: space.xxl * 2, alignItems: 'center', gap: space.md }} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <AppText variant="small" tone="muted">
        {label ?? t('common.loading')}
      </AppText>
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error?: Error; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <Empty
      icon="cloud-offline-outline"
      title={t('state.loadFail')}
      body={error?.message ?? t('common.retryBody')}
      action={onRetry ? t('common.retry') : undefined}
      onAction={onRetry}
    />
  );
}

export function Empty({ icon, title, body, action, onAction }: { icon: IconName; title: string; body?: string; action?: string; onAction?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ paddingVertical: space.xxl, paddingHorizontal: space.lg, alignItems: 'center', gap: space.sm }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 18,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: space.xs,
        }}>
        <Ionicons name={icon} size={26} color={colors.muted} />
      </View>
      <AppText variant="label" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {body && (
        <AppText variant="small" tone="muted" style={{ textAlign: 'center', maxWidth: 320 }}>
          {body}
        </AppText>
      )}
      {action && onAction && (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={{ marginTop: space.sm, paddingHorizontal: cta.paddingX, paddingVertical: cta.paddingY, minHeight: cta.minHeight, justifyContent: 'center', borderRadius: cta.radius, backgroundColor: colors.primary }}>
          <AppText variant="label" style={{ color: colors.onPrimary }}>
            {action}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}
