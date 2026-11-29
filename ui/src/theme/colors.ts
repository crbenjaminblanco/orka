export type ThemeName = 'light' | 'dark';

export type ColorTokens = {
  /** Fondo base: arena de día, casi negro de noche. */
  bg: string;
  /** Degradado muy suave del fondo, de arriba hacia abajo. */
  depthTop: string;
  depthBottom: string;
  /** Neblina del encabezado (compatibilidad): igual a depthTop. */
  mist: string;
  /** Capa: hoja donde va el contenido. */
  surface: string;
  surfaceAlt: string;
  border: string;
  /** Canto claro arriba de cada capa (la luz cae desde arriba). */
  caustic: string;
  /** Color de las sombras: marino, nunca gris. */
  shadow: string;
  text: string;
  muted: string;
  subtle: string;
  /** Tinte interactivo: marino de día, brasa de noche. */
  primary: string;
  primarySoft: string;
  onPrimary: string;
  /** Tarjeta marina con resplandor de brasa: el próximo paso y los momentos importantes. */
  deepFrom: string;
  deepTo: string;
  onDeep: string;
  onDeepMuted: string;
  /** Brasa: el naranja de atardecer. Relleno de la acción principal, acento itálico y resplandor. */
  ember: string;
  onEmber: string;
  /** Brasa para texto sobre fondo claro (la de relleno no alcanza contraste en letras). */
  emberText: string;
  /** Arena: neutro cálido para chips e íconos. */
  sand: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  debt: string;
  debtSoft: string;
  warning: string;
  warningSoft: string;
  /** Vidrio de las tarjetas: relleno, borde de luz y tono del desenfoque. */
  glass: string;
  glassBorder: string;
  blurTint: 'light' | 'dark';
  /** Líneas de un pelo y pistas de barras. */
  hairline: string;
  track: string;
  /** Tinte del acento: fondo, borde y texto de chips y botones translúcidos. */
  tint: string;
  tintBorder: string;
  onTint: string;
  /** Hoja modal (desglose) y campos flotantes. */
  sheet: string;
  /** Resplandor del fondo (respira arriba a la derecha). */
  glow: string;
  /** Color de la marca (la orca). */
  brand: string;
  dock: string;
  scrim: string;
};

/**
 * Orka (como la referencia de bienestar), un solo mundo: fondo teal-salvia y TODO encima es vidrio
 * translúcido con texto blanco. Los botones son píldoras blancas con texto teal; el teal profundo
 * marca selección (pestaña, barra elegida, etiquetas) y el naranja vive solo en círculos de ícono.
 * Los estados son tonos claros (menta, coral, ámbar, durazno) medidos sobre el vidrio: nada de
 * verde oscuro ni morado sobre verde.
 */
const light: ColorTokens = {
  bg: '#16314A',
  depthTop: '#08131F',
  depthBottom: '#5F7F98',
  mist: '#2E4F6B',
  surface: 'rgba(255,255,255,0.22)',
  surfaceAlt: 'rgba(255,255,255,0.10)',
  border: 'rgba(255,255,255,0.4)',
  caustic: 'rgba(255,255,255,0.9)',
  shadow: '#08131F',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.88)',
  subtle: 'rgba(255,255,255,0.78)',
  primary: '#FFFFFF',
  primarySoft: 'rgba(255,255,255,0.18)',
  onPrimary: '#08131F',
  deepFrom: '#08131F',
  deepTo: '#16314A',
  onDeep: '#FFFFFF',
  onDeepMuted: '#E3EEEB',
  ember: '#F2762E',
  onEmber: '#FFFFFF',
  emberText: '#FFD9BF',
  sand: 'rgba(255,255,255,0.4)',
  // Entra y sale se leen sobre el vidrio: verde nítido y naranja firme, no un verde casi negro ni un durazno pálido.
  income: '#128A52',
  incomeSoft: 'rgba(18,138,82,0.20)',
  expense: '#F2762E',
  expenseSoft: 'rgba(242,118,46,0.20)',
  debt: '#D4922A',
  debtSoft: 'rgba(212,146,42,0.20)',
  warning: '#FFE6A1',
  warningSoft: 'rgba(255,230,161,0.18)',
  glass: 'rgba(255,255,255,0.22)',
  glassBorder: 'rgba(255,255,255,0.55)',
  blurTint: 'dark',
  hairline: 'rgba(255,255,255,0.22)',
  track: 'rgba(255,255,255,0.24)',
  tint: 'rgba(255,255,255,0.16)',
  tintBorder: 'rgba(255,255,255,0.4)',
  onTint: '#FFFFFF',
  sheet: 'rgba(8,19,31,0.94)',
  glow: 'rgba(169,189,201,0.45)',
  brand: '#16314A',
  dock: '#08131F',
  scrim: 'rgba(8,19,31,0.55)',
};

/** Orka tiene un solo look (claro); el oscuro reutiliza la misma paleta por compatibilidad. */
const dark: ColorTokens = light;

export const themeColors: Record<ThemeName, ColorTokens> = { light, dark };
