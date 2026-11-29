import { fg, glassBlur, ink, liquid, themeTokens } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { Pressable, useWindowDimensions, View } from 'react-native';

import Assistant from '@/app/assistant';
import { useI18n } from '@/i18n';
import { useIaPanel } from '@/state/IaPanel';
import { fontFamily, layout, space } from '@/theme/tokens';
import { DroneMark } from '@/ui/Brand';
import { AppText } from '@/ui/Text';
import { Tap } from './Tap';

const FAB = 60;
const EDGE = space.xl;

type Hover = { hovered?: boolean; focused?: boolean; pressed?: boolean };

/**
 * Orka IA en la computadora: botón flotante abajo a la derecha que abre el chat en una ventana
 * sobre la página, como el chat de soporte de un sitio. Esc o × la cierran.
 */
const INVITE_KEY = 'orka.chatInvite';
const SUGGESTIONS = ['assistant.suggest1', 'assistant.suggest2', 'assistant.suggest3'] as const;

function inviteDismissed() {
  try {
    return window.sessionStorage.getItem(INVITE_KEY) === 'off';
  } catch {
    return false;
  }
}

/**
 * Invitación al chat: a los pocos segundos de entrar, un globo de vidrio junto al botón con una
 * pregunta de ejemplo que va cambiando, y un pulso suave en el botón. Se va al abrir el chat o con
 * "Ahora no" (no vuelve en esta visita).
 */
function ChatInvite({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(inviteDismissed);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (dismissed) return;
    const show = setTimeout(() => setVisible(true), 2500);
    return () => clearTimeout(show);
  }, [dismissed]);

  useEffect(() => {
    if (!visible || reduced) return;
    const turn = setInterval(() => setIndex((i) => (i + 1) % SUGGESTIONS.length), 3800);
    return () => clearInterval(turn);
  }, [visible, reduced]);

  if (dismissed || !visible) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(INVITE_KEY, 'off');
    } catch {
      // Sin almacenamiento: solo se cierra en esta pantalla.
    }
  };

  return (
    <>
      {/* Pulso: un anillo que sale del botón y se apaga, para que el ojo lo encuentre. */}
      {reduced ? null : (
        <MotiView
          pointerEvents="none"
          from={{ opacity: 0.55, scale: 1 }}
          animate={{ opacity: 0, scale: 1.6 }}
          transition={{ type: 'timing', duration: 1800, loop: true, repeatReverse: false } as never}
          style={{ position: 'absolute', right: EDGE, bottom: EDGE, width: FAB, height: FAB, borderRadius: FAB / 2, borderWidth: 2, borderColor: '#8B7CFF', zIndex: 40 }}
        />
      )}
      <MotiView
        from={{ opacity: 0, translateY: 10, scale: 0.96 }}
        animate={{ opacity: 1, translateY: 0, scale: 1 }}
        transition={{ type: 'timing', duration: 420 } as never}
        style={{ position: 'absolute', right: EDGE, bottom: EDGE + FAB + space.md, width: 280, zIndex: 41 }}>
        <View style={{ borderRadius: 20, padding: space.lg, gap: space.sm, ...(liquid('strong') as object) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Ionicons name="sparkles" size={14} color="#8B7CFF" />
            <AppText variant="caption" style={{ flex: 1, color: ink(0.72) }}>
              {t('invite.title')}
            </AppText>
            <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel={t('invite.dismiss')} hitSlop={8} style={{ cursor: 'pointer' } as object}>
              <Ionicons name="close" size={16} color={ink(0.6)} />
            </Pressable>
          </View>
          <Tap onPress={onOpen} accessibilityLabel={t(SUGGESTIONS[index])} scale={0.98}>
            <View style={{ gap: space.sm }}>
              <MotiView key={index} from={{ opacity: 0, translateY: 6 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 360 } as never}>
                <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.3, color: fg() }}>“{t(SUGGESTIONS[index])}”</AppText>
              </MotiView>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AppText variant="small" style={{ fontFamily: fontFamily.semibold, color: '#8B7CFF' }}>
                  {t('invite.cta')}
                </AppText>
                <Ionicons name="arrow-forward" size={14} color="#8B7CFF" />
              </View>
            </View>
          </Tap>
        </View>
      </MotiView>
    </>
  );
}

export function IaPanel() {
  const { t } = useI18n();
  const { open, setOpen, toggle } = useIaPanel();
  const { height } = useWindowDimensions();

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  // Alto de la ventana: hasta 680 px, sin tapar la barra de arriba ni el botón.
  const panelHeight = Math.min(680, height - layout.topBar - FAB - EDGE * 3);

  return (
    <>
      {open ? (
        <View
          accessibilityRole={'dialog' as never}
          accessibilityLabel={t('tabs.ai')}
          style={{
            position: 'absolute',
            right: EDGE,
            bottom: EDGE + FAB + space.md,
            width: layout.iaPanel,
            height: panelHeight,
            borderRadius: 24,
            overflow: 'hidden',
            backgroundColor: themeTokens().raised,
            ...glassBlur,
            borderWidth: 1,
            borderColor: ink(0.14),
            boxShadow: '0 24px 60px -12px rgba(0,0,0,0.7)',
            zIndex: 40,
          }}>
          <View style={{ height: 52, paddingLeft: space.lg, paddingRight: space.sm, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: ink(0.08) }}>
            <Ionicons name="sparkles" size={16} color={fg()} />
            <AppText style={{ marginLeft: space.sm, flex: 1, fontFamily: fontFamily.semibold, fontSize: 15, color: fg() }}>{t('tabs.ai')}</AppText>
            <Pressable
              onPress={() => setOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={(state) =>
                ({
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: (state as Hover).hovered ? ink(0.1) : 'transparent',
                  cursor: 'pointer',
                }) as object
              }>
              <Ionicons name="close" size={20} color={fg()} />
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            <Assistant embedded height={panelHeight - 52} />
          </View>
        </View>
      ) : null}

      {open ? null : <ChatInvite onOpen={() => setOpen(true)} />}
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={t('tabs.ai')}
        accessibilityState={{ expanded: open }}
        style={(state) => {
          const { hovered, focused } = state as Hover;
          return {
            position: 'absolute',
            right: EDGE,
            bottom: EDGE,
            width: FAB,
            height: FAB,
            borderRadius: FAB / 2,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: focused ? fg() : ink(0.35),
            boxShadow: '0 14px 30px -10px rgba(0,0,0,0.75)',
            transform: [{ scale: hovered ? 1.06 : 1 }],
            transitionProperty: 'transform',
            transitionDuration: '150ms',
            cursor: 'pointer',
            outlineStyle: 'none',
            zIndex: 41,
          } as object;
        }}>
        <LinearGradient colors={[...themeTokens().fab] as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        {open ? <Ionicons name="close" size={26} color={fg()} /> : <DroneMark size={38} />}
      </Pressable>
    </>
  );
}
