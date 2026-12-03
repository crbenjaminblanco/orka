import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Easing, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import type { IconName } from '@/lib/categories';
import { isLightTheme } from '@/theme/ink';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { useFmt } from './Amount';
import { CtaButton } from './Buttons';

export type PayOffFacts = {
  title: string;
  /** Lo que se debe hoy, en colones. */
  balance: number;
  /** La cuota de cada mes, en colones: lo que queda libre al saldarla. */
  monthly: number;
  /** Intereses que ya no se pagan si se salda hoy. */
  interestSaved: number;
  installmentsLeft: number;
  account: string;
  dateLabel: string;
};

/**
 * Hoja para saldar una deuda de una vez. Sólida (sin transparencia): el monto que se paga arriba, y abajo
 * lo que se gana (intereses, cuota libre, cuotas que ya no vienen) para decidir con números a la vista.
 */
export function PayOffSheet({ open, facts, onConfirm, onClose }: { open: boolean; facts: PayOffFacts; onConfirm: () => Promise<void>; onClose: () => void }) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const fmt = useFmt();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const light = isLightTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t('record.saveFail'));
    } finally {
      setBusy(false);
    }
  };

  const gains: { icon: IconName; text: string }[] = [
    ...(facts.interestSaved > 0 ? [{ icon: 'trending-down' as IconName, text: t('payoff.saves', { amount: fmt.compact(facts.interestSaved) }) }] : []),
    { icon: 'wallet-outline', text: t('payoff.frees', { amount: fmt.compact(facts.monthly) }) },
    ...(facts.installmentsLeft > 0
      ? [{ icon: 'calendar-clear-outline' as IconName, text: t(facts.installmentsLeft === 1 ? 'payoff.skipOne' : 'payoff.skipMany', { count: facts.installmentsLeft }) }]
      : []),
  ];

  return (
    <Modal transparent visible={open} animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center' }]}>
        <Pressable
          onPress={busy ? undefined : onClose}
          accessibilityRole="button"
          accessibilityLabel={t('payoff.notNow')}
          style={[StyleSheet.absoluteFill, { backgroundColor: light ? 'rgba(240,241,244,0.97)' : 'rgba(8,9,11,0.96)' }]}
        />
        <MotiView
          from={{ translateY: reduced ? 0 : 60, opacity: 0 }}
          animate={{ translateY: 0, opacity: 1 }}
          transition={{ type: 'timing', duration: reduced ? 0 : 320, easing: Easing.bezier(0.16, 1, 0.3, 1) } as never}
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: 520,
            backgroundColor: light ? '#FFFFFF' : '#16171A',
            borderTopLeftRadius: radius.card + 8,
            borderTopRightRadius: radius.card + 8,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: colors.hairline,
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: space.xl + insets.bottom,
            gap: space.lg,
          }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.track }} />

          <View style={{ gap: 4 }}>
            <AppText variant="caption" tone="muted">
              {t('payoff.title')} · {facts.title}
            </AppText>
            <AppText variant="small" tone="muted">
              {t('payoff.today')}
            </AppText>
            <AppText style={{ fontFamily: fontFamily.bold, fontSize: 36, lineHeight: 42, color: colors.text }} tabular>
              {fmt.money(facts.balance)}
            </AppText>
          </View>

          <View style={{ gap: space.sm }}>
            {gains.map((g) => (
              <View key={g.text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.incomeSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={g.icon} size={16} color={colors.income} />
                </View>
                <AppText variant="body" style={{ flex: 1 }}>
                  {g.text}
                </AppText>
              </View>
            ))}
          </View>

          <View style={{ borderRadius: radius.control, backgroundColor: colors.surfaceAlt, padding: space.md, gap: 6 }}>
            <Fact label={t('payoff.date')} value={facts.dateLabel} />
            <Fact label={t('payoff.account')} value={facts.account} />
          </View>

          <AppText variant="caption" tone="muted">
            {t('payoff.bankNote')}
          </AppText>

          {error ? (
            <AppText variant="small" style={{ color: colors.expense }}>
              {error}
            </AppText>
          ) : null}

          <View style={{ gap: space.sm }}>
            <CtaButton label={busy ? t('record.saving') : t('payoff.confirm', { amount: fmt.money(facts.balance) })} onPress={confirm} disabled={busy} />
            <CtaButton label={t('payoff.notNow')} onPress={onClose} disabled={busy} tone="glass" />
          </View>
        </MotiView>
      </View>
    </Modal>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
      <AppText variant="small" tone="muted">
        {label}
      </AppText>
      <AppText variant="small" style={{ fontFamily: fontFamily.semibold, textAlign: 'right', flexShrink: 1 }}>
        {value}
      </AppText>
    </View>
  );
}
