import type { TextStyle } from 'react-native';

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
  card: 28,
  sheet: 32,
  pill: 999,
} as const;

/** Familias de Poppins por peso: la fuente de toda la interfaz (geométrica, amable, como la referencia). */
export const fontFamily = {
  light: 'Poppins_300Light',
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  heavy: 'Poppins_800ExtraBold',
} as const;

/** Compatibilidad: devuelve el estilo de Geist para un peso, para textos fuera de `AppText`. */
export function systemFont(name: (typeof fontFamily)[keyof typeof fontFamily] = fontFamily.regular): TextStyle {
  return { fontFamily: name };
}

/**
 * Voz de Orka: Poppins en todo. Técnica de la referencia: frases en peso ligero y gris con la
 * palabra clave en seminegrita y tinta (`Em`).
 */
export const display = {
  regular: fontFamily.semibold,
  bold: fontFamily.bold,
} as const;

/** Barra de pestañas flotante en cápsula: 64 de alto + 8 de margen. */
export const dock = {
  height: 72,
  inset: 0,
} as const;

/** Espacio que deja el contenido abajo para no quedar bajo la barra. */
export const dockClearance = dock.height + space.xl;

export const layout = {
  /** Ancho de lectura: en pantallas grandes la app se compone como app, centrada. */
  appMax: 560,
  /** En el navegador, desde este ancho Orka se ve como sitio web: barra arriba, contenido a lo ancho. */
  siteFrom: 1024,
  /** Tope del contenido en modo sitio. */
  siteMax: 1200,
  /** Columna de pantallas secundarias (salario, detalle) en modo sitio. */
  readMax: 720,
  /** Barra superior del sitio. */
  topBar: 64,
  /** Ventana flotante del chat de Orka IA. */
  iaPanel: 400,
} as const;

export const hitSize = 44;

/**
 * Botón de texto (Entrar, Cancelar, Cerrar sesión, Guardar).
 * El de entrar es la medida: alto 52, radio 12 y padding para que la etiqueta no roce el borde.
 */
export const cta = {
  minHeight: 52,
  paddingX: 16,
  paddingY: 12,
  radius: 12,
  fontSize: 17,
} as const;
