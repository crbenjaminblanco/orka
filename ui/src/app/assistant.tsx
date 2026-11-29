import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { MotiView } from 'moti';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/api/client';
import { useAiStatus, useMe, useNeighbors, usePeriod } from '@/api/hooks';
import type { ChatTurn } from '@/api/types';
import { Backdrop } from '@/kit/Ambient';
import { Chips } from '@/kit/Buttons';
import { RowGroup } from '@/kit/Group';
import { InsightRow } from '@/kit/InsightCard';
import { Reveal } from '@/kit/Reveal';
import { SectionTitle } from '@/kit/Surfaces';
import { OrkaAIMark } from '@/kit/TabBar';
import { AiOrb } from '@/ui/Brand';
import { Tap } from '@/kit/Tap';
import { monthLabel } from '@/lib/dates';
import { insightsFor, type Insight, type InsightKind } from '@/lib/insights';
import { useMonth } from '@/state/MonthProvider';
import { OnBg, useAppTheme } from '@/theme/ThemeProvider';
import { dock, fontFamily, layout, space } from '@/theme/tokens';
import { AppText, Em } from '@/ui/Text';

type Filter = 'all' | InsightKind;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'alert', label: 'Atiende' },
  { value: 'tip', label: 'Oportunidades' },
  { value: 'good', label: 'Vas bien' },
  { value: 'info', label: 'Para saber' },
];

const QUESTIONS = [
  { q: '¿Qué deuda pago primero?', icon: 'flame-outline' as const },
  { q: '¿Cuánto puedo ahorrar este mes?', icon: 'leaf-outline' as const },
  { q: '¿Me conviene otro extrafinanciamiento?', icon: 'card-outline' as const },
  { q: '¿Cómo equilibro Fuerteventura?', icon: 'business-outline' as const },
];
const published = process.env.EXPO_PUBLIC_STATIC === '1';

const WHITE = '#FFFFFF';
const glassPill = { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)' } as const;

/** Los drones suben y bajan despacio, sin tapar el saludo. */
function Drift({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    y.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * 16 - 8 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Botón redondo de vidrio para la barra de navegación (como los de la referencia). */
function NavButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} scale={0.9}>
      <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', ...glassPill }}>
        <Ionicons name={icon} size={20} color={WHITE} />
      </View>
    </Tap>
  );
}

/** Orka IA: un asesor que habla de tus números. Consejos filtrables arriba, chat abajo. */
export default function Assistant() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { month } = useMonth();
  const period = usePeriod(month);
  const me = useMe();
  const { prev, next } = useNeighbors(month);
  const status = useAiStatus();
  const enabled = !!status.data?.configured;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [tipsOpen, setTipsOpen] = useState(false);
  const { consejos } = useLocalSearchParams<{ consejos?: string }>();
  // Con conversación abierta se ve el chat; "atrás" vuelve a los consejos sin borrar lo conversado.
  const [chatOpen, setChatOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    if (consejos !== '1') return;
    setChatOpen(false);
    setTipsOpen(true);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [consejos]);
  const insights = period.data ? insightsFor(period.data, next, prev) : [];
  const shown = filter === 'all' ? insights : insights.filter((i) => i.kind === filter);
  const filters = FILTERS.filter((f) => f.value === 'all' || insights.some((i) => i.kind === f.value)).map((f) => ({
    value: f.value,
    label: f.value === 'all' ? f.label : `${f.label} ${insights.filter((i) => i.kind === f.value).length}`,
  }));
  const name = me.data?.nombre ?? '';

  const send = async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || sending || !enabled) return;
    const history = turns;
    setTurns([...history, { role: 'user', text: trimmed }]);
    setChatOpen(true);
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
      {/* El mismo cielo teal que el resto de la app. */}
      <Backdrop />

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: bottom + 36 }} keyboardShouldPersistTaps="handled">
        <OnBg>
          <View style={{ width: '100%', maxWidth: layout.appMax, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: insets.top + space.md, gap: space.lg }}>
            {/* Sin título en el inicio: el saludo queda arriba. En el chat sí hay barra, para volver. */}
            {chatOpen || turns.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 }}>
              {chatOpen ? <NavButton icon="chevron-back" label="Volver a tus consejos" onPress={() => setChatOpen(false)} /> : <View style={{ width: 44 }} />}
              {chatOpen ? (
                <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.medium, fontSize: 18, color: WHITE }}>
                  Conversación
                </AppText>
              ) : (
                <View style={{ flex: 1 }} />
              )}
              {turns.length > 0 ? (
                <NavButton
                  icon={chatOpen ? 'create-outline' : 'chatbubble-ellipses-outline'}
                  label={chatOpen ? 'Nueva conversación' : 'Seguir la conversación'}
                  onPress={() => {
                    if (chatOpen) {
                      setTurns([]);
                      setChatOpen(false);
                    } else setChatOpen(true);
                  }}
                />
              ) : (
                <View style={{ width: 44 }} />
              )}
            </View>
            ) : null}

            {!chatOpen && !tipsOpen && (
              <View style={{ height: Math.max(560, windowHeight - insets.top - space.md - bottom - 36), justifyContent: 'center' }}>
                <View pointerEvents="none" style={{ alignItems: 'center', marginBottom: 64 }}>
                  <Drift>
                    <AiOrb size={176} />
                  </Drift>
                </View>
                <View style={{ alignItems: 'center', gap: 8, paddingBottom: 4 }}>
                  <AppText style={{ fontFamily: fontFamily.light, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, textAlign: 'center', color: 'rgba(255,255,255,0.96)' }}>
                    ¿En qué te <Em>ayudo</Em> hoy{name ? ',' : '?'}
                    {name ? (
                      <>
                        {'\n'}
                        <Em>{name}</Em>?
                      </>
                    ) : null}
                  </AppText>
                  <AppText variant="small" style={{ color: 'rgba(255,255,255,0.82)' }}>
                    Tu asesor financiero
                  </AppText>
                  {enabled ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, marginHorizontal: -space.lg, alignSelf: 'stretch' }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
                      {QUESTIONS.map(({ q, icon }) => (
                        <Tap key={q} onPress={() => send(q)} accessibilityLabel={q} scale={0.96}>
                          <View style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: WHITE, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Ionicons name={icon} size={15} color={colors.emberOnLight} />
                            <AppText variant="small" style={{ fontFamily: fontFamily.medium, color: '#17302C' }}>
                              {q}
                            </AppText>
                          </View>
                        </Tap>
                      ))}
                    </ScrollView>
                  ) : (
                    <View style={{ marginTop: 6, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: 22, ...glassPill }}>
                      <Ionicons name="information-circle-outline" size={20} color={WHITE} />
                      <AppText variant="small" style={{ flex: 1, color: WHITE }}>
                        {published ? 'El chat no está en esta vista; tus consejos sí.' : 'El chat se activa desde la computadora.'}
                      </AppText>
                    </View>
                  )}
                  <Tap
                    style={{ marginTop: 14 }}
                    onPress={() => {
                      setTipsOpen(true);
                      scroll.current?.scrollTo({ y: 0, animated: false });
                    }}
                    accessibilityLabel="Ver consejos"
                    scale={0.98}>
                    <View style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' }}>
                      <AppText style={{ fontFamily: fontFamily.medium, fontSize: 15, color: '#17302C' }}>Ver consejos</AppText>
                    </View>
                  </Tap>
                </View>
              </View>
            )}

            {!chatOpen && tipsOpen && (
              <MotiView
                from={reduced ? { opacity: 1, translateY: 0 } : { opacity: 0, translateY: 56 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'timing', duration: reduced ? 0 : 420 } as never}
                style={{ gap: 22, paddingBottom: 28 }}>
                <Tap
                  onPress={() => {
                    setTipsOpen(false);
                    if (consejos === '1') {
                      router.setParams({ consejos: '' });
                      router.navigate('/panel');
                    }
                  }}
                  accessibilityLabel="Atrás"
                  scale={0.98}
                  style={{ alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    <Ionicons name="chevron-back" size={16} color="rgba(255,255,255,0.92)" />
                    <AppText style={{ fontFamily: fontFamily.regular, fontSize: 16, color: 'rgba(255,255,255,0.92)' }}>Atrás</AppText>
                  </View>
                </Tap>
                <View style={{ gap: 6 }}>
                  <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.light, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: WHITE }}>
                    Consejos
                  </AppText>
                  <AppText variant="small" style={{ color: colors.subtle }}>
                    Para {monthLabel(month, false).toLowerCase()}
                  </AppText>
                </View>
                <Chips<Filter> options={filters} value={filter} onChange={setFilter} />
                <Reveal index={0}>
                  <TipsUnfold key={filter} tips={shown} />
                </Reveal>
              </MotiView>
            )}

            {/* Conversación: tus preguntas en burbuja blanca, Orka en vidrio con su avatar. */}
            {chatOpen &&
              turns.map((t, i) => {
                const mine = t.role === 'user';
                return (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%' }}>
                    {!mine ? (
                      <View style={{ width: 28, height: 28, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                        <LinearGradient colors={['#FFA56B', colors.ember]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                        <OrkaAIMark size={15} color={WHITE} />
                      </View>
                    ) : null}
                    <View
                      style={{
                        flexShrink: 1,
                        borderRadius: 22,
                        borderBottomRightRadius: mine ? 6 : 22,
                        borderBottomLeftRadius: mine ? 22 : 6,
                        paddingHorizontal: 16,
                        paddingVertical: 11,
                        ...(mine ? { backgroundColor: WHITE } : glassPill),
                      }}>
                      <AppText style={{ color: mine ? '#17302C' : WHITE, fontSize: 15.5, lineHeight: 22 }} selectable>
                        {t.text}
                      </AppText>
                    </View>
                  </View>
                );
              })}
            {chatOpen && sending ? (
              <View
                style={{ flexDirection: 'row', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 14, borderRadius: 22, marginLeft: 36, ...glassPill }}
                accessibilityLabel="Orka está pensando"
                accessibilityLiveRegion="polite">
                {[0, 1, 2].map((d) => (
                  <MotiView
                    key={d}
                    from={{ opacity: 0.3 }}
                    animate={{ opacity: 1 }}
                    transition={{ type: 'timing', duration: 500, delay: d * 160, loop: true, repeatReverse: true } as never}
                    style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: WHITE }}
                  />
                ))}
              </View>
            ) : null}
            {error ? (
              <AppText variant="small" style={{ color: WHITE }}>
                No pudimos responder: {error}
              </AppText>
            ) : null}
          </View>
        </OnBg>
      </ScrollView>

      {/* Campo flotante como el buscador de la referencia; solo aparece si el chat está encendido. */}
      {enabled ? (
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + space.md, paddingHorizontal: space.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            width: '100%',
            maxWidth: layout.appMax - space.lg * 2,
            alignSelf: 'center',
            height: 56,
            borderRadius: 28,
            paddingLeft: 6,
            paddingRight: 6,
            backgroundColor: 'rgba(15,61,56,0.78)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.45)',
            boxShadow: '0 12px 30px -14px rgba(10,30,27,0.6)',
          }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
            <OrkaAIMark size={18} color={WHITE} />
          </View>
          <TextInput
            value={text}
            onChangeText={setText}
            editable={enabled}
            placeholder={enabled ? 'Pregúntale a Orka…' : 'El chat no está disponible aquí'}
            placeholderTextColor="rgba(255,255,255,0.8)"
            onSubmitEditing={() => send(text)}
            returnKeyType="send"
            accessibilityLabel="Pregunta para Orka IA"
            style={{ flex: 1, minWidth: 0, height: '100%', color: WHITE, fontFamily: fontFamily.regular, fontSize: 16, outlineStyle: 'none' as never }}
          />
          <Tap
            onPress={() => send(text)}
            disabled={!enabled || !text.trim() || sending}
            accessibilityLabel="Enviar pregunta"
            scale={0.9}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="arrow-up" size={20} color={colors.primary} />
          </Tap>
        </View>
      </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** Pausa entre un consejo y el siguiente al desplegarlos. */
const TIP_STEP_MS = 320;

/**
 * Los consejos se despliegan de uno en uno: la tarjeta crece con cada fila y cada consejo
 * entra subiendo un poco. Con "reducir movimiento" aparecen todos juntos y quietos.
 * Al cambiar de filtro (key) vuelve a desplegarse desde el primero.
 */
function TipsUnfold({ tips }: { tips: Insight[] }) {
  const reduced = useReducedMotion();
  const [count, setCount] = useState(reduced ? tips.length : 0);
  useEffect(() => {
    if (reduced) {
      setCount(tips.length);
      return;
    }
    setCount(0);
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      setCount(n);
      if (n >= tips.length) clearInterval(timer);
    }, TIP_STEP_MS);
    return () => clearInterval(timer);
  }, [reduced, tips.length]);
  if (!tips.length) return null;
  return (
    <RowGroup>
      {tips.slice(0, Math.max(count, 1)).map((tip) => (
        <MotiView
          key={tip.id}
          from={reduced ? { opacity: 1, translateY: 0 } : { opacity: 0, translateY: 14 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: reduced ? 0 : 380 } as never}>
          <InsightRow insight={tip} />
        </MotiView>
      ))}
    </RowGroup>
  );
}
