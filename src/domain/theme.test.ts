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

  it('توفر ألوان نظام التصميم المتدرجة للوضعين مع ألوان الحالة المعدّلة لتباين AA', () => {
    expect(DESIGN_SYSTEM_PALETTES.dark.bgCanvas).toBe('#1B1719');
    expect(DESIGN_SYSTEM_PALETTES.dark.bgSection).toBe('#211B1E');
    expect(DESIGN_SYSTEM_PALETTES.dark.bgCard).toBe('#292125');
    expect(DESIGN_SYSTEM_PALETTES.dark.bgCardFeatured).toBe('#34252B');
    expect(DESIGN_SYSTEM_PALETTES.dark.ctaPrimaryBg).toBe('#E8C46F');
    expect(DESIGN_SYSTEM_PALETTES.dark.ctaPrimaryText).toBe('#1B1719');
    expect(DESIGN_SYSTEM_PALETTES.dark.textSecondary).toBe('#C7B9BD');

    expect(DESIGN_SYSTEM_PALETTES.light.bgCanvas).toBe('#FBF7F2');
    expect(DESIGN_SYSTEM_PALETTES.light.bgSection).toBe('#F3EBE4');
    expect(DESIGN_SYSTEM_PALETTES.light.bgCard).toBe('#FFFFFF');
    expect(DESIGN_SYSTEM_PALETTES.light.bgCardFeatured).toBe('#F8F0E8');
    expect(DESIGN_SYSTEM_PALETTES.light.ctaPrimaryBg).toBe('#651A29');
    expect(DESIGN_SYSTEM_PALETTES.light.ctaPrimaryHover).toBe('#4A1220');
    expect(DESIGN_SYSTEM_PALETTES.light.textSecondary).toBe('#6F5B61');
    expect(DESIGN_SYSTEM_PALETTES.light.statusSuccess).toBe('#166534');
    expect(DESIGN_SYSTEM_PALETTES.light.statusWarning).toBe('#92400E');
    expect(DESIGN_SYSTEM_PALETTES.light.statusDanger).toBe('#B91C1C');
    expect(DESIGN_SYSTEM_PALETTES.light.brandGoldText).toBe('#8A641B');
  });
});
