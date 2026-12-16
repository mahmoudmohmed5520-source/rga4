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
  bgCard: string;
  bgInput: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  ctaPrimaryBg: string;
  ctaPrimaryText: string;
  statusSuccess: string;
  statusWarning: string;
  statusDanger: string;
}

export const DESIGN_SYSTEM_PALETTES: Record<AppTheme, ThemePaletteTokens> = {
  dark: {
    bgCanvas: '#4A1220',
    bgCard: '#5A1626',
    bgInput: '#3D0E1A',
    borderSubtle: '#7A2A3A',
    textPrimary: '#FFFFFF',
    // تم تعديله من #AA8189 (تباين 3.94:1 على البطاقة و4.44:1 على الخلفية) إلى #C9A3AB (تباين 5.90:1 و6.66:1)
    textSecondary: '#C9A3AB',
    ctaPrimaryBg: '#E8C46F',
    ctaPrimaryText: '#2E2E30',
    statusSuccess: '#5FD3A0',
    statusWarning: '#F6D58A',
    statusDanger: '#FF8A7A',
  },
  light: {
    bgCanvas: '#FBF7F2',
    bgCard: '#FFFFFF',
    bgInput: '#F6EFE7',
    borderSubtle: '#E9DFD6',
    textPrimary: '#2B1B1F',
    textSecondary: '#6E4F56',
    ctaPrimaryBg: '#7A2A3A',
    ctaPrimaryText: '#FFFFFF',
    statusSuccess: '#15803D',
    statusWarning: '#B45309',
    statusDanger: '#B91C1C',
  },
};
