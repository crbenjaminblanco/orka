import { fg, glassBlur, ink, themeTokens } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import Assistant from '@/app/assistant';
import { useI18n } from '@/i18n';
import { useIaPanel } from '@/state/IaPanel';
import { fontFamily, layout, space } from '@/theme/tokens';
import { DroneMark } from '@/ui/Brand';
import { AppText } from '@/ui/Text';

const FAB = 60;
const EDGE = space.xl;

type Hover = { hovered?: boolean; focused?: boolean; pressed?: boolean };

/**
 * Orka IA en la computadora: botón flotante abajo a la derecha que abre el chat en una ventana
 * sobre la página, como el chat de soporte de un sitio. Esc o × la cierran.
 */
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
