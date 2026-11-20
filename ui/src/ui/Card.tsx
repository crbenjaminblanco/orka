import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function Card({ children, style, padded = true, onPress, accessibilityLabel }: Props) {
  const { colors, name } = useAppTheme();
  // Superficie blanca y plana; en oscuro, un borde fino la separa del fondo.
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: padded ? space.lg : 0,
    borderWidth: name === 'dark' ? 1 : 0,
    borderColor: colors.border,
  };
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}
