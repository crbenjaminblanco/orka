export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  control: 14,
  card: 24,
  sheet: 32,
  pill: 999,
} as const;

export const fontFamily = {
  light: 'Urbanist_300Light',
  regular: 'Urbanist_400Regular',
  medium: 'Urbanist_500Medium',
  semibold: 'Urbanist_600SemiBold',
  bold: 'Urbanist_700Bold',
  heavy: 'Urbanist_800ExtraBold',
} as const;

/** Barra inferior blanca de ancho completo (sin flotar). */
export const dock = {
  height: 62,
  inset: 0,
} as const;

/** Espacio que deja el contenido abajo para no quedar bajo la barra. */
export const dockClearance = dock.height + space.xl;

export const layout = {
  /** Ancho de lectura: en pantallas grandes la app se compone como app, centrada. */
  appMax: 560,
  /** Desde este ancho, Inicio y Análisis se arman en dos columnas. */
  wideFrom: 960,
  wideMax: 1080,
} as const;

export const hitSize = 44;
