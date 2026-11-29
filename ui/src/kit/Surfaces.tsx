import { glassBlur, isLightTheme } from '@/theme/ink';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { depth } from '@/theme/depth';
import { OnBg, OnCard, OnDeep, useAppTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

/**
 * Superficies de Orka: por defecto, casi invisibles sobre el negro, con borde de 1 px y un brillo
 * suave arriba (esquinas de 28). `dark` es la superficie profunda, para lo que debe destacar.
 */
type Glow = 'none' | 'warm' | 'dark';

export function Frost({ radius: r, glow = 'none' }: { radius: number; glow?: Glow }) {
  const { colors } = useAppTheme();
  const dark = glow === 'dark';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, overflow: 'hidden' }}>
      {dark ? (
        <LinearGradient colors={[colors.deepFrom, colors.deepTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      ) : (
        // Superficie casi invisible sobre el negro, con un brillo suave arriba (como una tarjeta de iOS).
        <>
          <View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.glass }, glassBlur]} />
          <LinearGradient colors={['rgba(255,255,255,0.06)', 'rgba(255,255,255,0)']} locations={[0, 0.5]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        </>
      )}
      {glow === 'warm' ? (
        // Luz violeta muy suave en la esquina inferior derecha (tono de la aurora).
        <LinearGradient
          colors={['rgba(139,124,255,0)', 'rgba(139,124,255,0)', 'rgba(139,124,255,0.16)']}
          locations={[0, 0.55, 1]}
          start={{ x: 0.2, y: 0.1 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      ) : dark ? (
        // Luz azul arriba a la izquierda que se apaga antes del texto (tono de la aurora).
        <LinearGradient
          colors={['rgba(36,131,255,0.35)', 'rgba(139,124,255,0.1)', 'rgba(139,124,255,0)']}
          locations={[0, 0.35, 0.7]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      ) : null}
      {/* Borde de luz y brillo interior arriba, como el vidrio de iOS. */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, borderWidth: 1, borderColor: dark ? 'rgba(255,255,255,0.14)' : colors.glassBorder, boxShadow: `inset 0 1px 0 ${isLightTheme() ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.10)'}` } as object} />
    </View>
  );
}

/** Panel principal de una pantalla (el número que más importa): vidrio blanco con calidez naranja. */
export function Glass({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'sunset' | 'paper' }) {
  const { colors, name } = useAppTheme();
  return (
    <View style={[{ borderRadius: radius.card }, depth(colors, name, 2)]}>
      <Frost radius={radius.card} />
      <OnCard>
        <View style={[{ padding: space.xl, gap: space.lg }, style]}>{children}</View>
      </OnCard>
    </View>
  );
}

/** El próximo paso: la única tarjeta oscura (carbón) con luz naranja arriba; texto blanco. */
export function Deep({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, name } = useAppTheme();
  return (
    <View style={[{ borderRadius: radius.card }, depth(colors, name, 3)]}>
      <Frost radius={radius.card} glow="dark" />
      <OnDeep>
        <View style={[{ padding: space.xl, gap: space.md }, style]}>{children}</View>
      </OnDeep>
    </View>
  );
}

/** Lista larga en un grupo de vidrio (sin tirador: no se arrastra). */
export function Sheet({ title, right, children, style }: { title?: string; right?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, name } = useAppTheme();
  return (
    <View style={[{ borderRadius: radius.card, paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.lg, gap: space.md }, depth(colors, name, 2), style]}>
      <Frost radius={radius.card} />
      <OnCard>
      {title || right ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
          {title ? (
            <AppText variant="heading" accessibilityRole="header">
              {title}
            </AppText>
          ) : (
            <View />
          )}
          {right}
        </View>
      ) : null}
      {children}
      </OnCard>
    </View>
  );
}

/** Bloque de contenido: vidrio esmerilado. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, name } = useAppTheme();
  return (
    <View style={[{ borderRadius: radius.card }, depth(colors, name, 2)]}>
      <Frost radius={radius.card} />
      <OnCard>
        <View style={[{ padding: space.lg, gap: space.md }, style]}>{children}</View>
      </OnCard>
    </View>
  );
}

/** Título de sección con acción opcional a la derecha. */
export function SectionTitle({ title, action }: { title: ReactNode; action?: ReactNode }) {
  const { layer } = useAppTheme();
  const row = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {action}
    </View>
  );
  // Dentro de una tarjeta va en tinta; directo sobre el fondo, en blanco (palabra clave en negrita).
  if (layer === 'card') return row;
  return (
    <OnBg>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {action}
      </View>
    </OnBg>
  );
}
