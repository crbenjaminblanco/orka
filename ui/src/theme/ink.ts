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

export function themeTokens() {
  return active;
}
