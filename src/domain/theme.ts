export type AppTheme = 'dark' | 'light';

export const APP_THEMES: readonly AppTheme[] = ['dark', 'light'] as const;

export const DEFAULT_APP_THEME: AppTheme = 'dark';

export function isValidAppTheme(value: unknown): value is AppTheme {
  return value === 'dark' || value === 'light';
}

export function normalizeAppTheme(value: unknown): AppTheme {
  return isValidAppTheme(value) ? value : DEFAULT_APP_THEME;
}

export function toggleAppTheme(current: AppTheme): AppTheme {
  return current === 'dark' ? 'light' : 'dark';
}

export interface ThemePaletteTokens {
  bgCanvas: string;
  bgSection: string;
  bgCard: string;
  bgCardFeatured: string;
  bgInput: string;
  borderSubtle: string;
  brandBurgundy: string;
  brandBurgundyStrong: string;
  brandGold: string;
  brandGoldText: string;
  brandDustyRose: string;
  textPrimary: string;
  textSecondary: string;
  ctaPrimaryBg: string;
  ctaPrimaryHover: string;
  ctaPrimaryText: string;
  statusSuccess: string;
  statusWarning: string;
  statusDanger: string;
}

export const DESIGN_SYSTEM_PALETTES: Record<AppTheme, ThemePaletteTokens> = {
  dark: {
    bgCanvas: '#1B1719',
    bgSection: '#211B1E',
    bgCard: '#292125',
    bgCardFeatured: '#34252B',
    bgInput: '#211B1E',
    borderSubtle: '#49363D',
    brandBurgundy: '#651A29',
    brandBurgundyStrong: '#7A2A3A',
    brandGold: '#E8C46F',
    brandGoldText: '#E8C46F',
    brandDustyRose: '#AA8189',
    textPrimary: '#FFFFFF',
    textSecondary: '#C7B9BD',
    ctaPrimaryBg: '#E8C46F',
    ctaPrimaryHover: '#DFB85B',
    ctaPrimaryText: '#1B1719',
    statusSuccess: '#5FD3A0',
    statusWarning: '#F6D58A',
    statusDanger: '#FF8A7A',
  },
  light: {
    bgCanvas: '#FBF7F2',
    bgSection: '#F3EBE4',
    bgCard: '#FFFFFF',
    bgCardFeatured: '#F8F0E8',
    bgInput: '#FBF7F2',
    borderSubtle: '#E9DFD6',
    brandBurgundy: '#651A29',
    brandBurgundyStrong: '#4A1220',
    brandGold: '#B88B37',
    brandGoldText: '#8A641B',
    brandDustyRose: '#AA8189',
    textPrimary: '#2B1B1F',
    textSecondary: '#6F5B61',
    ctaPrimaryBg: '#651A29',
    ctaPrimaryHover: '#4A1220',
    ctaPrimaryText: '#FFFFFF',
    statusSuccess: '#166534',
    statusWarning: '#92400E',
    statusDanger: '#B91C1C',
  },
};
