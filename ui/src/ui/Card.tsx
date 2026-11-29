import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { Frost } from '@/kit/Surfaces';
import { OnCard } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function Card({ children, style, padded = true, onPress, accessibilityLabel }: Props) {
  // Vidrio esmerilado, igual que el resto de las tarjetas.
  const base: ViewStyle = { borderRadius: radius.card, padding: padded ? space.lg : 0 };
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}>
        <Frost radius={radius.card} />
        <OnCard>{children}</OnCard>
      </Pressable>
    );
  }
  return (
    <View style={[base, style]}>
      <Frost radius={radius.card} />
      <OnCard>{children}</OnCard>
    </View>
  );
}
