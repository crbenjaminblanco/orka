import { themeColors, type ColorTokens } from './colors';

/**
 * Colores del tema activo fuera de los hooks (como `translate` para el idioma).
 * AppThemeProvider los fija antes de pintar y vuelve a montar la app al cambiar de tema,
 * así que leerlos al pintar siempre da el tema correcto.
 */
let active: ColorTokens = themeColors.dark;

export function setInkTheme(tokens: ColorTokens) {
  active = tokens;
}

/** Tinta del tema con transparencia: blanco de noche, casi negro de día. */
export function ink(alpha: number) {
  return `rgba(${active.inkRgb},${alpha})`;
}

/** Color de primer plano pleno (texto e íconos sobre el fondo). */
export function fg() {
  return active.text;
}

/** Lo que va encima de un relleno `fg()`: el botón destacado (blanco con texto oscuro de noche). */
export function onFg() {
  return active.onPrimary;
}

/** El tema activo es el claro (tinta oscura). */
export function isLightTheme() {
  return active.inkRgb !== '255,255,255';
}

/** Desenfoque del fondo para el cristal (solo web; en el teléfono nativo queda la translucidez). */
export const glassBlur = { backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' } as object;

/**
 * Campo de texto: el mismo vidrio sereno de la franja "Consejo del día" (relleno del vidrio del
 * tema, borde fino y desenfoque), sin sombra. Todos los inputs se ven así.
 */
export function fieldGlass(): object {
  return { backgroundColor: active.glass, borderWidth: 1, borderColor: active.glassBorder, ...(glassBlur as object) };
}

type Strength = 'soft' | 'regular' | 'strong';

/**
 * Vidrio líquido (como iOS moderno), en ambos temas: relleno translúcido con desenfoque del
 * fondo, borde de luz y un brillo interior arriba. Reemplaza los grises planos de pastillas,
 * chips, campos y menús. `strong` es para lo que flota encima (menús, ventanas).
 */
export function liquid(strength: Strength = 'regular'): object {
  const light = isLightTheme();
  const fill = light ? { soft: 0.38, regular: 0.55, strong: 0.78 }[strength] : { soft: 0.06, regular: 0.09, strong: 0.0 }[strength];
  const blur = strength === 'strong' ? 40 : 24;
  return {
    backgroundColor: light ? `rgba(255,255,255,${fill})` : strength === 'strong' ? 'rgba(24,25,30,0.78)' : `rgba(255,255,255,${fill})`,
    borderWidth: 1,
    borderColor: light ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.14)',
    boxShadow: light
      ? 'inset 0 1px 0 rgba(255,255,255,0.95), 0 8px 24px -12px rgba(30,41,82,0.22)'
      : 'inset 0 1px 0 rgba(255,255,255,0.10), 0 10px 30px -14px rgba(0,0,0,0.7)',
    backdropFilter: `blur(${blur}px) saturate(180%)`,
    WebkitBackdropFilter: `blur(${blur}px) saturate(180%)`,
  };
}

export function themeTokens() {
  return active;
}
