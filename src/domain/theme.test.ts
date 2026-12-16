import {describe, expect, it} from 'vitest';
import {
  DEFAULT_APP_THEME,
  DESIGN_SYSTEM_PALETTES,
  isValidAppTheme,
  normalizeAppTheme,
  toggleAppTheme,
} from './theme';

describe('وحدة المظهر (الوضع الغامق والفاتح)', () => {
  it('تعتمد الوضع الغامق كافتراضي وتتحقق من قيم المظهر وتُطبّع القيم غير الصالحة', () => {
    expect(DEFAULT_APP_THEME).toBe('dark');
    expect(isValidAppTheme('dark')).toBe(true);
    expect(isValidAppTheme('light')).toBe(true);
    expect(isValidAppTheme('system')).toBe(false);
    expect(isValidAppTheme(null)).toBe(false);

    expect(normalizeAppTheme('light')).toBe('light');
    expect(normalizeAppTheme('dark')).toBe('dark');
    expect(normalizeAppTheme('invalid')).toBe('dark');
    expect(normalizeAppTheme(undefined)).toBe('dark');
  });

  it('تبدّل بين الوضع الغامق والوضع الفاتح بدقة', () => {
    expect(toggleAppTheme('dark')).toBe('light');
    expect(toggleAppTheme('light')).toBe('dark');
  });

  it('توفر ألوان نظام التصميم المعتمدة للوضعين مع تحسين النص الثانوي الغامق للتباين', () => {
    expect(DESIGN_SYSTEM_PALETTES.dark.bgCanvas).toBe('#4A1220');
    expect(DESIGN_SYSTEM_PALETTES.dark.bgCard).toBe('#5A1626');
    expect(DESIGN_SYSTEM_PALETTES.dark.ctaPrimaryBg).toBe('#E8C46F');
    expect(DESIGN_SYSTEM_PALETTES.dark.textSecondary).toBe('#C9A3AB');

    expect(DESIGN_SYSTEM_PALETTES.light.bgCanvas).toBe('#FBF7F2');
    expect(DESIGN_SYSTEM_PALETTES.light.bgCard).toBe('#FFFFFF');
    expect(DESIGN_SYSTEM_PALETTES.light.ctaPrimaryBg).toBe('#7A2A3A');
  });
});
