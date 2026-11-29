import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useI18n, type Locale } from '@/i18n';
import { Tap } from '@/kit/Tap';
import { fontFamily } from '@/theme/tokens';
import { AppText } from './Text';

const OPTIONS: { code: Locale; label: string; short: string }[] = [
  { code: 'es', label: 'Español', short: 'ES' },
  { code: 'en', label: 'English', short: 'EN' },
];

export function languageName(locale: Locale) {
  return OPTIONS.find((option) => option.code === locale)?.label ?? OPTIONS[0].label;
}

/** Cerrado muestra ES o EN. `names` usa la palabra completa (dentro de Ajustes). */
export function LanguageMenu({ align = 'end', names = false }: { align?: 'start' | 'end'; names?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const current = OPTIONS.find((option) => option.code === locale) ?? OPTIONS[0];
  const start = align === 'start';

  return (
    <View style={{ alignItems: start ? 'flex-start' : 'flex-end', alignSelf: start ? 'flex-start' : 'flex-end', zIndex: 4 }}>
      <Tap onPress={() => setOpen((value) => !value)} accessibilityLabel={`${t('common.language')}, ${current.label}`} scale={0.97}>
        <View
          style={{
            minHeight: 36,
            paddingLeft: 12,
            paddingRight: 10,
            borderRadius: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: 'rgba(255,255,255,0.14)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.4)',
          }}>
          <AppText style={{ fontFamily: fontFamily.semibold, fontSize: names ? 15 : 13, letterSpacing: names ? 0 : 0.4, color: '#FFFFFF' }}>{names ? current.label : current.short}</AppText>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color="rgba(255,255,255,0.8)" />
        </View>
      </Tap>
      {open ? (
        <View
          style={{
            position: 'absolute',
            top: 42,
            left: start ? 0 : undefined,
            right: start ? undefined : 0,
            minWidth: 168,
            borderRadius: 14,
            overflow: 'hidden',
            backgroundColor: '#10283C',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.28)',
          }}>
          {OPTIONS.map((option) => {
            const selected = locale === option.code;
            return (
              <Pressable
                key={option.code}
                onPress={() => {
                  setLocale(option.code);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={{ paddingHorizontal: 14, paddingVertical: 12, backgroundColor: selected ? 'rgba(255,255,255,0.1)' : 'transparent' }}>
                <AppText style={{ fontFamily: selected ? fontFamily.semibold : fontFamily.regular, fontSize: 14, color: '#FFFFFF' }}>{option.label}</AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
