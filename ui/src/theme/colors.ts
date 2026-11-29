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
  /** Brasa para íconos y texto sobre blanco (píldoras blancas): 4.6:1. */
  emberOnLight: string;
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
  depthBottom: '#1B3449',
  mist: '#163049',
  surface: 'rgba(255,255,255,0.14)',
  surfaceAlt: 'rgba(255,255,255,0.10)',
  border: 'rgba(255,255,255,0.4)',
  caustic: 'rgba(255,255,255,0.9)',
  shadow: '#08131F',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.92)',
  subtle: 'rgba(255,255,255,0.85)',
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
  emberOnLight: '#C2541A',
  sand: 'rgba(255,255,255,0.4)',
  // Estados medidos sobre el vidrio en el punto más claro del fondo (WCAG): menta ≥ 4.7:1,
  // coral y ámbar ≥ 4.2:1 (se usan en montos grandes y negritas, que piden 3:1). Verde = pagado/entra.
  income: '#A6F7C9',
  incomeSoft: 'rgba(166,247,201,0.18)',
  expense: '#FFD0BA',
  expenseSoft: 'rgba(255,208,186,0.18)',
  debt: '#FFD98F',
  debtSoft: 'rgba(255,217,143,0.18)',
  warning: '#FFEBB5',
  warningSoft: 'rgba(255,235,181,0.16)',
  glass: 'rgba(255,255,255,0.14)',
  glassBorder: 'rgba(255,255,255,0.55)',
  blurTint: 'dark',
  hairline: 'rgba(255,255,255,0.22)',
  track: 'rgba(255,255,255,0.24)',
  tint: 'rgba(255,255,255,0.16)',
  tintBorder: 'rgba(255,255,255,0.4)',
  onTint: '#FFFFFF',
  sheet: 'rgba(8,19,31,0.94)',
  glow: 'rgba(169,189,201,0.12)',
  brand: '#16314A',
  dock: '#08131F',
  scrim: 'rgba(8,19,31,0.55)',
};

/** Orka tiene un solo look (claro); el oscuro reutiliza la misma paleta por compatibilidad. */
const dark: ColorTokens = light;

export const themeColors: Record<ThemeName, ColorTokens> = { light, dark };
