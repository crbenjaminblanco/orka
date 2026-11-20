import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/api/client';
import { useAiStatus, useNeighbors, usePeriod } from '@/api/hooks';
import type { ChatTurn } from '@/api/types';
import { Chips } from '@/kit/Buttons';
import { InsightCard } from '@/kit/InsightCard';
import { Reveal } from '@/kit/Reveal';
import { SectionTitle } from '@/kit/Surfaces';
import { Tap } from '@/kit/Tap';
import { monthLabel } from '@/lib/dates';
import { insightsFor } from '@/lib/insights';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { dock, fontFamily, layout, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

const QUESTIONS = ['¿Qué deuda pago primero?', '¿Cuánto puedo ahorrar este mes?', '¿Me conviene otro extrafinanciamiento?', '¿Cómo equilibro Fuerteventura?'];
const published = process.env.EXPO_PUBLIC_STATIC === '1';

/** Orka IA: tus recomendaciones del mes y un chat para preguntar sobre tus números. */
export default function Assistant() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { month } = useMonth();
  const period = usePeriod(month);
  const { prev, next } = useNeighbors(month);
  const status = useAiStatus();
  const enabled = !!status.data?.configured;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const insights = period.data ? insightsFor(period.data, next, prev) : [];

  const send = async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || sending || !enabled) return;
    const history = turns;
    setTurns([...history, { role: 'user', text: trimmed }]);
    setText('');
    setError(null);
    setSending(true);
    try {
      const { reply } = await api.chat(trimmed, history, month);
      setTurns((t) => [...t, { role: 'model', text: reply }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    }
  };

  const bottom = dock.height + insets.bottom;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: bottom + 96 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: layout.appMax, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: insets.top + space.lg, gap: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="sparkles" size={22} color={colors.onPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="title" accessibilityRole="header">
                Orka IA
              </AppText>
              <AppText variant="small" tone="muted">
                Tu asesor para {monthLabel(month, false).toLowerCase()}
              </AppText>
            </View>
          </View>

          {turns.length === 0 && (
            <>
              <SectionTitle title="Lo que ves en tus números" />
              {insights.map((i, n) => (
                <Reveal key={i.id} index={n}>
                  <InsightCard insight={i} />
                </Reveal>
              ))}
              <SectionTitle title="Pregúntale a Orka" />
              {enabled ? (
                <Chips options={QUESTIONS.map((q) => ({ value: q, label: q }))} value={'' as string} onChange={(q) => send(q)} />
              ) : (
                <View style={{ backgroundColor: colors.surface, borderRadius: radius.card, padding: space.lg, gap: 4 }}>
                  <AppText variant="label">El chat está apagado</AppText>
                  <AppText variant="small" tone="muted">
                    {published
                      ? 'En esta vista del teléfono el chat no está. Las recomendaciones de arriba sí.'
                      : 'El chat se enciende desde la computadora. Las recomendaciones de arriba funcionan igual.'}
                  </AppText>
                </View>
              )}
            </>
          )}

          {turns.map((t, i) => {
            const mine = t.role === 'user';
            return (
              <View
                key={i}
                style={{
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '86%',
                  backgroundColor: mine ? colors.primary : colors.surface,
                  borderRadius: 22,
                  borderBottomRightRadius: mine ? 6 : 22,
                  borderBottomLeftRadius: mine ? 22 : 6,
                  paddingHorizontal: 16,
                  paddingVertical: 11,
                }}>
                <AppText style={{ color: mine ? colors.onPrimary : colors.text, fontSize: 15.5, lineHeight: 22 }} selectable>
                  {t.text}
                </AppText>
              </View>
            );
          })}
          {sending && (
            <AppText variant="small" tone="muted" accessibilityLiveRegion="polite">
              Orka está pensando…
            </AppText>
          )}
          {error && (
            <AppText variant="small" tone="expense">
              {error}
            </AppText>
          )}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + space.md, paddingHorizontal: space.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            width: '100%',
            maxWidth: layout.appMax - space.lg * 2,
            alignSelf: 'center',
            backgroundColor: colors.surface,
            borderRadius: radius.pill,
            paddingLeft: space.lg,
            paddingRight: 6,
            height: 56,
            shadowColor: '#0E1116',
            shadowOpacity: 0.08,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 8 },
            elevation: 4,
          }}>
          <Ionicons name="sparkles-outline" size={18} color={colors.subtle} />
          <TextInput
            value={text}
            onChangeText={setText}
            editable={enabled}
            placeholder={enabled ? 'Pregunta sobre tus finanzas' : 'El chat no está disponible aquí'}
            placeholderTextColor={colors.subtle}
            onSubmitEditing={() => send(text)}
            returnKeyType="send"
            accessibilityLabel="Pregunta para Orka IA"
            style={{ flex: 1, minWidth: 0, height: '100%', color: colors.text, fontFamily: fontFamily.medium, fontSize: 15.5, outlineStyle: 'none' as never }}
          />
          <Tap
            onPress={() => send(text)}
            disabled={!enabled || !text.trim() || sending}
            accessibilityLabel="Enviar pregunta"
            scale={0.9}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />
          </Tap>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
