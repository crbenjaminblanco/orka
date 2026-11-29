import * as Haptics from 'expo-haptics';
import { MotiView } from 'moti';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, type AccessibilityRole, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

type Props = {
  onPress?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { selected?: boolean; expanded?: boolean; disabled?: boolean; checked?: boolean };
  disabled?: boolean;
  /** Cuánto se encoge al presionar (1 = nada). */
  scale?: number;
  /** Ya no se usa (se quitó la inclinación 3D); se acepta para no romper llamadas viejas. */
  tilt?: number;
  hitSlop?: number;
};

/**
 * Todo lo tocable de Orka: al presionarlo se encoge apenas, como en iOS, y vuelve con un resorte,
 * con un toque háptico en el teléfono. Con mouse, al pasar encima se eleva 2 px y crece apenas.
 * Con "reducir movimiento" solo baja la opacidad.
 */
export function Tap({ onPress, children, style, scale = 0.97, disabled, accessibilityRole = 'button', tilt: _tilt, ...a11y }: Props) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();
  const down = pressed && !reduced;
  // Con mouse: se eleva un poco y crece apenas, como los controles de visionOS / iOS en iPad.
  const lift = hovered && !pressed && !disabled && !reduced;
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      style={Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: disabled ? 'default' : 'pointer' } as object) : undefined}
      {...a11y}>
      <MotiView
        animate={{ opacity: disabled ? 0.45 : pressed && reduced ? 0.7 : 1, scale: down ? scale : lift ? 1.015 : 1, translateY: lift ? -2 : 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 340, mass: 0.6 } as never}
        style={style}>
        {children}
      </MotiView>
    </Pressable>
  );
}
