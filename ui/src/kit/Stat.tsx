import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { translate } from '@/i18n';
import { useAppTheme } from '@/theme/ThemeProvider';
import { AppText } from '@/ui/Text';
import { Tap } from './Tap';

/**
 * Un dato tocable: etiqueta, valor y una flechita que avisa que se puede abrir su distribución.
 */
export function Stat({ label, children, onPress, style }: { label: string; children: ReactNode; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const { colors } = useAppTheme();
  return (
    <Tap onPress={onPress} accessibilityLabel={translate('stat.seeBreakdown', { label })} scale={0.96} style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 6 }}>
        <AppText variant="small" tone="muted" numberOfLines={1}>
          {label}
        </AppText>
        <Ionicons name="chevron-forward" size={13} color={colors.subtle} />
      </View>
      {children}
    </Tap>
  );
}
