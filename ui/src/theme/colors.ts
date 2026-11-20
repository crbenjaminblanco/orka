export type ThemeName = 'light' | 'dark';

export type ColorTokens = {
  bg: string;
  /** Neblina del encabezado: el fondo se aclara hacia arriba. */
  mist: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  subtle: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  debt: string;
  debtSoft: string;
  warning: string;
  warningSoft: string;
  /** Teal del logo: solo para la marca y detalles mínimos. */
  brand: string;
  dock: string;
  scrim: string;
};

/**
 * Casi monocromático: blanco, grises de niebla y negro para lo importante.
 * El color queda solo para el estado (verde entra, rojo sale, violeta deuda).
 */
const light: ColorTokens = {
  bg: '#EEF1F4',
  mist: '#DCE3E9',
  surface: '#FFFFFF',
  surfaceAlt: '#F2F4F7',
  border: '#E5E9ED',
  text: '#0E1116',
  muted: '#6A717C',
  subtle: '#A0A7B1',
  primary: '#0E1116',
  primarySoft: '#E8EBEF',
  onPrimary: '#FFFFFF',
  income: '#16A34A',
  incomeSoft: '#E6F6EC',
  expense: '#E5484D',
  expenseSoft: '#FDECEC',
  debt: '#6D5BD0',
  debtSoft: '#EEEBFA',
  warning: '#C2710C',
  warningSoft: '#FCF1E3',
  brand: '#0E8C7E',
  dock: '#FFFFFF',
  scrim: 'rgba(14,17,22,0.4)',
};

const dark: ColorTokens = {
  bg: '#0B0D10',
  mist: '#1A2128',
  surface: '#15181D',
  surfaceAlt: '#1D2127',
  border: '#272C33',
  text: '#F3F4F6',
  muted: '#9CA3AE',
  subtle: '#69717C',
  primary: '#F3F4F6',
  primarySoft: '#23282F',
  onPrimary: '#0B0D10',
  income: '#4ADE80',
  incomeSoft: '#12301E',
  expense: '#FF6B6F',
  expenseSoft: '#3A1A1D',
  debt: '#A99CF5',
  debtSoft: '#241F45',
  warning: '#F5B544',
  warningSoft: '#3A2D12',
  brand: '#2DD4BF',
  dock: '#15181D',
  scrim: 'rgba(0,0,0,0.55)',
};

export const themeColors: Record<ThemeName, ColorTokens> = { light, dark };

/**
 * Tarjeta de saldo tipo vidrio con un brillo iridiscente: igual en ambos temas,
 * como una tarjeta física. Su texto es oscuro.
 */
export const ocean = {
  base: 'rgba(255,255,255,0.78)',
  deep: '#FFFFFF',
  accent: '#0E8C7E',
  text: '#0E1116',
  muted: '#6A717C',
  track: 'rgba(14,17,22,0.08)',
  expense: '#E5484D',
  debt: '#6D5BD0',
  income: '#16A34A',
} as const;
