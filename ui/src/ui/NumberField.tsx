import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space, systemFont } from '@/theme/tokens';
import { AppText } from './Text';

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** money: ₡ con miles · percent: muestra 10,67 y guarda 0.1067 · day / count: enteros. */
  kind: 'money' | 'percent' | 'day' | 'count';
  hint?: string;
};

const group = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2 });

function display(value: number, kind: Props['kind']) {
  if (!Number.isFinite(value)) return '';
  if (kind === 'percent') return group.format(Math.round(value * 10000) / 100);
  if (kind === 'money') return group.format(value);
  return String(value);
}

function parse(text: string, kind: Props['kind']) {
  // Acepta "1 234 567,89", "1.234.567,89" o "1234567.89".
  const clean = text.replace(/[\s  ₡%]/g, '');
  const lastComma = clean.lastIndexOf(',');
  const lastDot = clean.lastIndexOf('.');
  let normalized = clean;
  if (lastComma > lastDot) normalized = clean.replace(/\./g, '').replace(',', '.');
  else if (lastDot > lastComma && clean.split('.').length > 2) normalized = clean.replace(/\./g, '');
  else normalized = clean.replace(/,/g, '');
  const n = Number(normalized);
  if (!Number.isFinite(n)) return null;
  if (kind === 'percent') return n / 100;
  if (kind === 'day' || kind === 'count') return Math.round(n);
  return n;
}

export function NumberField({ label, value, onChange, kind, hint }: Props) {
  const { colors } = useAppTheme();
  // Mientras se escribe se respeta el texto crudo; al salir se muestra formateado.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? display(value, kind);

  const prefix = kind === 'money' ? '₡' : null;
  const suffix = kind === 'percent' ? '%' : null;

  return (
    <View style={{ gap: 6 }}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: 48,
          borderRadius: radius.control,
          borderWidth: 1.5,
          borderColor: draft !== null ? colors.primary : colors.border,
          backgroundColor: colors.surfaceAlt,
          paddingHorizontal: space.md,
          gap: 4,
        }}>
        {prefix && <AppText variant="label" tone="muted">{prefix}</AppText>}
        <TextInput
          value={text}
          onChangeText={(next) => {
            setDraft(next);
            const parsed = parse(next, kind);
            if (parsed !== null) onChange(parsed);
          }}
          onFocus={() => setDraft(display(value, kind))}
          onBlur={() => setDraft(null)}
          keyboardType={kind === 'money' || kind === 'percent' ? 'decimal-pad' : 'number-pad'}
          inputMode={kind === 'money' || kind === 'percent' ? 'decimal' : 'numeric'}
          accessibilityLabel={label}
          style={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            color: colors.text,
            ...systemFont(fontFamily.semibold),
            fontSize: 16,
            fontVariant: ['tabular-nums'],
            outlineStyle: 'none' as never,
          }}
        />
        {suffix && <AppText variant="label" tone="muted">{suffix}</AppText>}
      </View>
      {hint && (
        <AppText variant="caption" tone="subtle">
          {hint}
        </AppText>
      )}
    </View>
  );
}
