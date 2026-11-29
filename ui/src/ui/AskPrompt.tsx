import { ink } from '@/theme/ink';
import { View } from 'react-native';

import { AppText } from './Text';

/** Texto del campo para preguntarle a Orka, sin puntos: no parecen una carga. */
export function AskPrompt({ label, color = ink(0.85) }: { label: string; color?: string }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <AppText variant="body" numberOfLines={1} style={{ color }}>
        {label}
      </AppText>
    </View>
  );
}
