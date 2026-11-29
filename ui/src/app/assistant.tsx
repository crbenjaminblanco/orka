import { translate , useI18n } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { MotiView } from 'moti';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Image, Platform, ScrollView, TextInput, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/api/client';
import type { MessageKey } from '@/i18n/messages';
import { useAiStatus, useMe, useNeighbors, usePeriod } from '@/api/hooks';
import type { ChatTurn } from '@/api/types';
import { Backdrop } from '@/kit/Ambient';
import { Chips } from '@/kit/Buttons';
import { Markdown } from '@/kit/Markdown';
import { RowGroup } from '@/kit/Group';
import { Avatar } from '@/kit/Rows';
import { InsightRow } from '@/kit/InsightCard';
import { Reveal, Rise } from '@/kit/Reveal';
import { SectionTitle } from '@/kit/Surfaces';
import { BAR_HEIGHT, OrkaAIMark } from '@/kit/TabBar';
import { AiOrb } from '@/ui/Brand';
import { Tap } from '@/kit/Tap';
import { monthLabel } from '@/lib/dates';
import { insightsFor, type Insight, type InsightKind } from '@/lib/insights';
import { useAuth } from '@/state/Auth';
import { useAvatarPhoto } from '@/state/AvatarPhoto';
import { useMonth } from '@/state/MonthProvider';
import { OnBg, useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, layout, space } from '@/theme/tokens';
import { AccountButton } from '@/ui/AccountMenu';
import { AskPrompt } from '@/ui/AskPrompt';
import { AppText, Em } from '@/ui/Text';

type Filter = 'all' | InsightKind;

const FILTERS: { value: Filter; label: MessageKey }[] = [
  { value: 'all', label: 'assistant.filterAll' },
  { value: 'alert', label: 'assistant.filterAlert' },
  { value: 'tip', label: 'assistant.filterTip' },
  { value: 'good', label: 'assistant.filterGood' },
  { value: 'info', label: 'assistant.filterInfo' },
];

const published = process.env.EXPO_PUBLIC_STATIC === '1';

const WHITE = '#FFFFFF';
const glassPill = { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' } as const;

/** Logo junto a Orka; foto (o inicial) junto a lo que escribes. */
function ChatFace({ who }: { who: 'orka' | 'me' }) {
  const { colors } = useAppTheme();
  const me = useMe();
  const auth = useAuth();
  const { uri } = useAvatarPhoto();
  const size = 32;
  if (who === 'orka') {
    return (
      <View
        accessibilityLabel="Orka"
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Image source={require('../../assets/brand/orka-mark.png')} accessibilityIgnoresInvertColors resizeMode="contain" style={{ width: size * 0.72, height: size * 0.72 }} />
      </View>
    );
  }
  const name = me.data?.nombre ?? '';
  const initial = (name[0] || auth.email[0] || 'O').toUpperCase();
  return <Avatar initials={initial} image={uri} size={size} />;
}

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

/**
 * Orka IA: un asesor que habla de tus números. Consejos filtrables arriba, chat abajo.
 * `embedded`: va dentro del panel lateral del sitio, sin pestañas ni cuenta (ya están en la barra de arriba).
 */
export default function Assistant({ embedded = false, height }: { embedded?: boolean; /** Alto de la ventana del chat en el sitio. */ height?: number } = {}) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const safe = useSafeAreaInsets();
  const insets = embedded ? { top: 0, bottom: 0, left: 0, right: 0 } : safe;
  const { height: screenHeight } = useWindowDimensions();
  // En la ventana flotante del sitio, la altura útil es la de esa ventana.
  const windowHeight = embedded && height ? height : screenHeight;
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
  // Respuesta en curso: el texto recibido hasta ahora, lo que Orka está haciendo y si ya terminó.
  const [live, setLive] = useState<{ text: string; status: string; done: boolean } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Seguir el final de la conversación mientras llega la respuesta, salvo que subas a leer.
  const follow = useRef(true);
  const [awayFromEnd, setAwayFromEnd] = useState(false);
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
    label: f.value === 'all' ? t(f.label) : `${t(f.label)} ${insights.filter((i) => i.kind === f.value).length}`,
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
    setLive({ text: '', status: '', done: false });
    follow.current = true;
    setAwayFromEnd(false);
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const reply = await api.chatStream(trimmed, history, month, {
        signal: controller.signal,
        onDelta: (delta) => setLive((l) => (l ? { ...l, text: l.text + delta, status: '' } : l)),
        onStatus: (status) => setLive((l) => (l ? { ...l, status } : l)),
      });
      // Se queda el texto que ya llegó (sin reemplazarlo al final, para que no salte); la versión
      // final solo se usa si por alguna razón no llegó ningún trozo.
      setLive((l) => (l ? { ...l, text: l.text || reply, status: '', done: true } : l));
    } catch (e) {
      if (controller.signal.aborted) {
        // Detenida por ti: queda lo que alcanzó a llegar.
        setLive((l) => (l ? { ...l, status: '', done: true } : l));
      } else {
        setLive(null);
        setSending(false);
        setError((e as Error).message);
      }
    } finally {
      abortRef.current = null;
    }
  };

  // Cuando el texto en vivo terminó de aparecer, pasa a ser un turno más de la conversación.
  const commitLive = useCallback(() => {
    setLive((l) => {
      if (l?.done) {
        const reply = l.text.trim();
        if (reply) setTurns((t) => [...t, { role: 'model', text: reply }]);
        setSending(false);
        return null;
      }
      return l;
    });
  }, []);

  const stop = () => abortRef.current?.abort();

  const toEnd = (animated = true) => {
    follow.current = true;
    setAwayFromEnd(false);
    scroll.current?.scrollToEnd({ animated });
  };

  // Borde superior de la barra de pestañas (flota a space.sm del borde seguro): el campo va 12 pt
  // por encima, así nunca la toca.
  const bottom = embedded ? space.lg : insets.bottom + space.sm + BAR_HEIGHT + 12;

  const askBar = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        width: '100%',
        height: 56,
        borderRadius: 28,
        paddingLeft: 6,
        paddingRight: 6,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.14)',
      }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}>
        <OrkaAIMark size={18} color={WHITE} />
      </View>
      <View style={{ flex: 1, minWidth: 0, height: '100%', justifyContent: 'center' }}>
        <TextInput
          value={text}
          onChangeText={setText}
          editable={enabled}
          placeholder=""
          placeholderTextColor="rgba(255,255,255,0.5)"
          onSubmitEditing={() => send(text)}
          returnKeyType="send"
          accessibilityLabel={t('assistant.askA11y')}
          style={{ flex: 1, minWidth: 0, height: '100%', color: WHITE, fontFamily: fontFamily.regular, fontSize: 16, outlineStyle: 'none' as never }}
        />
        {!text ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'center' }}>
            {enabled ? <AskPrompt label={t('assistant.ask')} /> : <AppText variant="body" numberOfLines={1} style={{ color: 'rgba(255,255,255,0.85)' }}>{t('assistant.askOff')}</AppText>}
          </View>
        ) : null}
      </View>
      <Tap
        onPress={() => (sending ? stop() : send(text))}
        disabled={!enabled || (!sending && !text.trim())}
        accessibilityLabel={sending ? t('assistant.stop') : t('assistant.send')}
        scale={0.9}
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' }}>
        {sending ? <View style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: colors.brand }} /> : <Ionicons name="arrow-up" size={20} color={colors.brand} />}
      </Tap>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* El mismo cielo teal que el resto de la app. */}
      <Backdrop />
      {!embedded && !(chatOpen || turns.length > 0) ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + space.md, left: 0, right: 0, zIndex: 5, alignItems: 'center' }}>
          <View pointerEvents="box-none" style={{ width: '100%', maxWidth: layout.appMax, paddingHorizontal: space.lg, flexDirection: 'row', justifyContent: 'flex-end' }}>
            <AccountButton />
          </View>
        </View>
      ) : null}

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        // Aire para el campo flotante (56 pt) y la barra de pestañas: lo último nunca queda tapado.
        contentContainerStyle={{ paddingBottom: bottom + (enabled ? 56 + 28 : 24) }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        scrollEventThrottle={32}
        onScroll={(e) => {
          if (!chatOpen) return;
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          const fromEnd = contentSize.height - (contentOffset.y + layoutMeasurement.height);
          // Si subes más de un poco, deja de seguir el final; si vuelves abajo, lo retoma.
          follow.current = fromEnd < 120;
          setAwayFromEnd(fromEnd > 240);
        }}
        onContentSizeChange={() => {
          if (chatOpen && follow.current) scroll.current?.scrollToEnd({ animated: false });
        }}>
        <OnBg>
          <View style={{ width: '100%', maxWidth: layout.appMax, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: insets.top + space.md, gap: space.lg }}>
            {/* Sin título en el inicio: el saludo queda arriba. En el chat sí hay barra, para volver. */}
            {chatOpen || turns.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 }}>
              {chatOpen ? <NavButton icon="chevron-back" label={t('assistant.backTips')} onPress={() => setChatOpen(false)} /> : <View style={{ width: 44 }} />}
              {chatOpen ? (
                <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.medium, fontSize: 18, color: WHITE }}>
                  {t('assistant.thread')}
                </AppText>
              ) : (
                <View style={{ flex: 1 }} />
              )}
              {turns.length > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <NavButton
                    icon={chatOpen ? 'create-outline' : 'chatbubble-ellipses-outline'}
                    label={chatOpen ? t('assistant.newThread') : t('assistant.continueThread')}
                    onPress={() => {
                      if (chatOpen) {
                        setTurns([]);
                        setChatOpen(false);
                      } else setChatOpen(true);
                    }}
                  />
                  {embedded ? null : <AccountButton />}
                </View>
              ) : embedded ? null : (
                <AccountButton />
              )}
            </View>
            ) : null}

            {!chatOpen && !tipsOpen && (
              <View style={{ height: embedded ? windowHeight - space.md - bottom - (enabled ? 56 + 28 : 24) - 4 : Math.max(560, windowHeight - insets.top - space.md - bottom - 36), justifyContent: 'center' }}>
                {/* El velero queda pegado a la pregunta: el lienzo de luces trae aire propio abajo. */}
                <View pointerEvents="none" style={{ alignItems: 'center', marginBottom: -6 }}>
                  <Drift>
                    <AiOrb size={embedded ? 120 : 176} />
                  </Drift>
                </View>
                <View style={{ alignItems: 'center', gap: 12, paddingBottom: 4 }}>
                  <Rise>
                  <AppText style={{ fontFamily: fontFamily.semibold, fontSize: embedded ? 28 : 36, lineHeight: embedded ? 31 : 39, letterSpacing: embedded ? -1 : -1.5, textAlign: 'center', color: '#FFFFFF' }}>
                    {t('assistant.helpA')}<Em glow="ember">{t('assistant.helpEm')}</Em>{t('assistant.helpB')}{name ? ',' : '?'}
                    {name ? (
                      <>
                        {'\n'}
                        <Em>{name}</Em>?
                      </>
                    ) : null}
                  </AppText>
                  </Rise>
                  <Rise line={1}>
                  <AppText variant="small" style={{ color: 'rgba(255,255,255,0.72)' }}>
                    {t('assistant.role')}
                  </AppText>
                  </Rise>
                  {/* Solo "Ver consejos": las preguntas se escriben abajo, así queda espacio. */}
                  {!enabled ? (
                    <View style={{ marginTop: 6, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: 22, ...glassPill }}>
                      <Ionicons name="information-circle-outline" size={20} color={WHITE} />
                      <AppText variant="small" style={{ flex: 1, color: WHITE }}>
                        {published ? t('assistant.chatOffWeb') : t('assistant.chatOffLocal')}
                      </AppText>
                    </View>
                  ) : null}
                  <Tap
                    onPress={() => {
                      setTipsOpen(true);
                      scroll.current?.scrollTo({ y: 0, animated: false });
                    }}
                    accessibilityLabel={t('assistant.tips')}
                    scale={0.98}>
                    <View style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: WHITE, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="bulb-outline" size={15} color={colors.emberOnLight} />
                      <AppText variant="small" style={{ fontFamily: fontFamily.medium, color: '#0D0E10' }}>
                        {t('assistant.tips')}
                      </AppText>
                    </View>
                  </Tap>
                  {enabled && !embedded ? <View style={{ alignSelf: 'stretch', marginTop: 16 }}>{askBar}</View> : null}
                  {/* Preguntas listas para tocar, como atajos: escribir es opcional. */}
                  {enabled ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, marginTop: embedded ? 4 : 2 }}>
                      {(['assistant.suggest1', 'assistant.suggest2', 'assistant.suggest3'] as const).map((key) => (
                        <Tap key={key} onPress={() => send(t(key))} accessibilityLabel={t(key)} scale={0.96}>
                          <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
                            <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fontFamily.medium }}>
                              {t(key)}
                            </AppText>
                          </View>
                        </Tap>
                      ))}
                    </View>
                  ) : null}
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
                  accessibilityLabel={t('assistant.back')}
                  scale={0.98}
                  style={{ alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    <Ionicons name="chevron-back" size={16} color="rgba(255,255,255,0.92)" />
                    <AppText style={{ fontFamily: fontFamily.regular, fontSize: 16, color: 'rgba(255,255,255,0.92)' }}>{t('assistant.back')}</AppText>
                  </View>
                </Tap>
                <View style={{ gap: 6 }}>
                  <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.light, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: WHITE }}>
                    {t('assistant.advice')}
                  </AppText>
                  <AppText variant="small" style={{ color: colors.subtle }}>
                    {t('assistant.forMonth', { month: monthLabel(month, false).toLowerCase() })}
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
                    {mine ? null : <ChatFace who="orka" />}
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
                      {mine ? (
                        <AppText style={{ color: '#0D0E10', fontSize: 15.5, lineHeight: 22 }} selectable>
                          {t.text}
                        </AppText>
                      ) : (
                        <Markdown text={t.text} />
                      )}
                    </View>
                    {mine ? <ChatFace who="me" /> : null}
                  </View>
                );
              })}
            {chatOpen && live ? (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, alignSelf: 'flex-start', maxWidth: '88%' }}>
                <ChatFace who="orka" />
                <View style={{ flexShrink: 1, borderRadius: 22, borderBottomLeftRadius: 6, paddingHorizontal: 16, paddingVertical: 11, ...glassPill }} accessibilityLiveRegion="polite">
                  {live.text ? (
                    <LiveReply text={live.text} done={live.done} reduced={reduced} onCaughtUp={commitLive} />
                  ) : (
                    <Thinking label={live.status || t('assistant.thinking')} />
                  )}
                </View>
              </View>
            ) : null}
            {error ? (
              <AppText variant="small" style={{ color: WHITE }}>
                {translate('assistant.replyFailed', { error })}
              </AppText>
            ) : null}
          </View>
        </OnBg>
      </ScrollView>

      {/* Desvanecido abajo: la conversación se apaga antes de llegar al campo y a la barra, sin chocar. */}
      {chatOpen ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0)', colors.depthBottom, colors.depthBottom]}
          locations={[0, 0.45, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottom + 56 + 36 }}
        />
      ) : null}

      {/* Volver al final cuando subiste a leer mientras Orka sigue escribiendo o hay mensajes nuevos. */}
      {chatOpen && awayFromEnd ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 56 + 12, alignItems: 'center' }}>
          <Tap onPress={() => toEnd()} accessibilityLabel={t('assistant.toEnd')} scale={0.92}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px -10px rgba(0,0,0,0.6)' }}>
              <Ionicons name="arrow-down" size={18} color={colors.brand} />
            </View>
          </Tap>
        </View>
      ) : null}

      {/* En el inicio va pegado a «Ver consejos». Al chatear o leer consejos, flota sobre la barra. */}
      {/* En la ventana del sitio el campo vive siempre abajo, como en un chat. */}
      {enabled && (embedded || chatOpen || tipsOpen) ? (
      <View style={{ position: 'absolute', left: 0, right: 0, bottom, paddingHorizontal: space.lg, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: layout.appMax - space.lg * 2 }}>{askBar}</View>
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

/**
 * Texto de Orka mientras llega: aparece de forma pareja (no a saltos), más rápido cuando hay mucho
 * pendiente, y ya formateado. Al alcanzar el final de una respuesta terminada avisa con `onCaughtUp`.
 */
function LiveReply({ text, done, reduced, onCaughtUp }: { text: string; done: boolean; reduced: boolean; onCaughtUp: () => void }) {
  const [shown, setShown] = useState(reduced ? text.length : 0);
  const target = useRef(text.length);
  useEffect(() => {
    target.current = text.length;
  }, [text]);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const tick = () => {
      setShown((n) => {
        const backlog = target.current - n;
        if (backlog <= 0) return target.current;
        return n + Math.max(2, Math.ceil(backlog / 10));
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  const visible = reduced ? text.length : Math.min(shown, text.length);
  const caughtUp = done && visible >= text.length;
  useEffect(() => {
    if (caughtUp) onCaughtUp();
  }, [caughtUp, onCaughtUp]);

  return <Markdown text={text.slice(0, visible)} />;
}

/** Puntos que respiran con lo que Orka está haciendo ("Revisando tus números…"). */
function Thinking({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={label}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[0, 1, 2].map((d) => (
          <MotiView
            key={d}
            from={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            transition={{ type: 'timing', duration: 500, delay: d * 160, loop: true, repeatReverse: true } as never}
            style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: WHITE }}
          />
        ))}
      </View>
      <AppText variant="small" style={{ color: 'rgba(255,255,255,0.85)' }}>
        {label}
      </AppText>
    </View>
  );
}
