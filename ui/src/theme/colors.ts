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
  bg: '#4A6D67',
  depthTop: '#58796F',
  depthBottom: '#3E5D57',
  mist: '#628078',
  surface: 'rgba(255,255,255,0.22)',
  surfaceAlt: 'rgba(255,255,255,0.10)',
  border: 'rgba(255,255,255,0.4)',
  caustic: 'rgba(255,255,255,0.9)',
  shadow: '#0F3D38',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.88)',
  subtle: 'rgba(255,255,255,0.78)',
  primary: '#FFFFFF',
  primarySoft: 'rgba(255,255,255,0.18)',
  onPrimary: '#0F3D38',
  deepFrom: '#0F3D38',
  deepTo: '#24564F',
  onDeep: '#FFFFFF',
  onDeepMuted: '#E3EEEB',
  ember: '#F2762E',
  onEmber: '#FFFFFF',
  emberText: '#FFD9BF',
  sand: 'rgba(255,255,255,0.4)',
  // Positivos en verde oscuro (pedido): se lee sobre el vidrio en cifras de 15 pt o más en negrita.
  income: '#063F2B',
  incomeSoft: 'rgba(6,63,43,0.18)',
  // Negativos en naranja (no rojo): el mismo acento de la marca, aclarado para leerse sobre el teal.
  expense: '#FFB27E',
  expenseSoft: 'rgba(255,178,126,0.18)',
  debt: '#FFD3AE',
  debtSoft: 'rgba(255,211,174,0.18)',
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
  sheet: 'rgba(36,70,64,0.97)',
  glow: 'rgba(255,255,255,0.28)',
  brand: '#0F3D38',
  dock: '#0F3D38',
  scrim: 'rgba(10,30,27,0.5)',
};

/** Orka tiene un solo look (claro); el oscuro reutiliza la misma paleta por compatibilidad. */
const dark: ColorTokens = light;

export const themeColors: Record<ThemeName, ColorTokens> = { light, dark };
