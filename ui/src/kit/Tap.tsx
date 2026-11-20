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
  accessibilityState?: { selected?: boolean; expanded?: boolean; disabled?: boolean };
  disabled?: boolean;
  /** Cuánto se encoge al presionar (1 = nada). */
  scale?: number;
  hitSlop?: number;
};

/** Todo lo tocable de la app: se hunde un poco al presionar y da un toque háptico en el teléfono. */
export function Tap({ onPress, children, style, scale = 0.97, disabled, accessibilityRole = 'button', ...a11y }: Props) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      {...a11y}>
      <MotiView
        animate={{ scale: pressed && !reduced ? scale : 1, opacity: disabled ? 0.45 : 1 }}
        transition={{ type: 'timing', duration: 120 } as never}
        style={style}>
        {children}
      </MotiView>
    </Pressable>
  );
}
