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
  /** Luces difusas del fondo (azul, violeta, rosa). */
  aurora: readonly { color: string; opacity: number }[];
  /** Viñeteado de abajo: de transparente al tono del fondo. */
  vignette: readonly [string, string];
  /** Canales RGB de la tinta del tema (blanco de noche, casi negro de día), para ink(alfa). */
  inkRgb: string;
  /** Superficie elevada opaca: ventana del chat, menús. */
  raised: string;
  /** Degradado del botón redondo del chat. */
  fab: readonly [string, string];
};

/**
 * Orka, un solo mundo casi negro (como una app moderna de iOS): superficies apenas visibles con
 * borde de 1 px, texto blanco con jerarquía por opacidad (100 / 72 / 50 %), botones blancos con
 * texto casi negro y un solo acento cálido (dorado → ámbar) para lo que importa.
 * Los estados son tonos claros (menta, coral, ámbar, durazno) medidos sobre el vidrio: nada de
 * verde oscuro ni morado sobre verde.
 */
const dark: ColorTokens = {
  bg: '#0D0E10',
  depthTop: '#07080A',
  depthBottom: '#141518',
  mist: '#111215',
  surface: 'rgba(255,255,255,0.06)',
  surfaceAlt: 'rgba(255,255,255,0.04)',
  border: 'rgba(255,255,255,0.14)',
  caustic: 'rgba(255,255,255,0.9)',
  shadow: '#08090B',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.72)',
  subtle: 'rgba(255,255,255,0.5)',
  primary: '#FFFFFF',
  primarySoft: 'rgba(255,255,255,0.10)',
  onPrimary: '#08090B',
  deepFrom: '#1C1D21',
  deepTo: '#121316',
  onDeep: '#FFFFFF',
  onDeepMuted: 'rgba(255,255,255,0.72)',
  ember: '#7C8CFF',
  onEmber: '#FFFFFF',
  emberText: '#C9CFFF',
  emberOnLight: '#4F5BD5',
  sand: 'rgba(255,255,255,0.4)',
  // Estados de la misma familia que el degradado del acento, sobre el negro (WCAG ≥ 4.5:1):
  // menta = entra / pagado, rosa = sale, violeta = deuda, amarillo = aviso.
  income: '#3DDC97',
  incomeSoft: 'rgba(61,220,151,0.14)',
  expense: '#FF6B8B',
  expenseSoft: 'rgba(255,107,139,0.14)',
  debt: '#B49BFF',
  debtSoft: 'rgba(180,155,255,0.14)',
  warning: '#FFD166',
  warningSoft: 'rgba(255,209,102,0.14)',
  glass: 'rgba(255,255,255,0.045)',
  glassBorder: 'rgba(255,255,255,0.10)',
  blurTint: 'dark',
  hairline: 'rgba(255,255,255,0.08)',
  track: 'rgba(255,255,255,0.12)',
  tint: 'rgba(255,255,255,0.08)',
  tintBorder: 'rgba(255,255,255,0.16)',
  onTint: '#FFFFFF',
  sheet: 'rgba(20,21,24,0.98)',
  glow: 'rgba(36,131,255,0.10)',
  brand: '#0D0E10',
  dock: '#08090B',
  scrim: 'rgba(8,9,11,0.55)',
  aurora: [
    { color: '#2483FF', opacity: 0.22 },
    { color: '#8B7CFF', opacity: 0.16 },
    { color: '#FF66F4', opacity: 0.1 },
  ],
  vignette: ['rgba(7,8,10,0)', 'rgba(7,8,10,0.6)'],
  inkRgb: '255,255,255',
  raised: '#141518',
  fab: ['#34353A', '#16171A'],
};

/**
 * Tema claro, la misma idea de día: lienzo gris muy claro, tarjetas blancas con borde fino,
 * tinta casi negra con jerarquía por opacidad, la aurora más tenue y los mismos acentos, más
 * profundos para que se lean sobre blanco.
 */
const light: ColorTokens = {
  bg: '#F5F6F8',
  depthTop: '#F5F6F8',
  depthBottom: '#ECEEF2',
  mist: '#F5F6F8',
  surface: 'rgba(255,255,255,0.5)',
  surfaceAlt: 'rgba(255,255,255,0.35)',
  border: 'rgba(13,14,16,0.12)',
  caustic: 'rgba(255,255,255,0.9)',
  shadow: '#0D0E10',
  text: '#0D0E10',
  muted: 'rgba(13,14,16,0.68)',
  subtle: 'rgba(13,14,16,0.48)',
  primary: '#0D0E10',
  primarySoft: 'rgba(13,14,16,0.08)',
  onPrimary: '#FFFFFF',
  deepFrom: '#FFFFFF',
  deepTo: '#EEF0F5',
  onDeep: '#0D0E10',
  onDeepMuted: 'rgba(13,14,16,0.68)',
  ember: '#5B6CFF',
  onEmber: '#FFFFFF',
  emberText: '#3644C8',
  emberOnLight: '#4F5BD5',
  sand: 'rgba(13,14,16,0.12)',
  income: '#0E9F6E',
  incomeSoft: 'rgba(14,159,110,0.12)',
  expense: '#E0245E',
  expenseSoft: 'rgba(224,36,94,0.10)',
  debt: '#6E4FF0',
  debtSoft: 'rgba(110,79,240,0.10)',
  warning: '#A86A00',
  warningSoft: 'rgba(214,150,0,0.12)',
  glass: 'rgba(255,255,255,0.42)',
  glassBorder: 'rgba(255,255,255,0.75)',
  blurTint: 'light',
  hairline: 'rgba(13,14,16,0.08)',
  track: 'rgba(13,14,16,0.08)',
  tint: 'rgba(13,14,16,0.05)',
  tintBorder: 'rgba(13,14,16,0.12)',
  onTint: '#0D0E10',
  sheet: 'rgba(255,255,255,0.72)',
  glow: 'rgba(36,131,255,0.08)',
  brand: '#0D0E10',
  dock: 'rgba(255,255,255,0.6)',
  scrim: 'rgba(13,14,16,0.3)',
  aurora: [
    { color: '#2483FF', opacity: 0.32 },
    { color: '#8B7CFF', opacity: 0.26 },
    { color: '#FF66F4', opacity: 0.22 },
  ],
  vignette: ['rgba(245,246,248,0)', 'rgba(245,246,248,0.25)'],
  inkRgb: '13,14,16',
  raised: 'rgba(255,255,255,0.66)',
  fab: ['#FFFFFF', '#E9EBF0'],
};

export const themeColors: Record<ThemeName, ColorTokens> = { light, dark };
