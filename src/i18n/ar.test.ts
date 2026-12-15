import {describe, expect, it} from 'vitest';
import {PHASE1_SECTIONS} from '@/src/domain/navigation';
import {AR_STRINGS} from './ar';

describe('قاموس النصوص العربي المركزي (AR_STRINGS)', () => {
  it('يوفر اسم التطبيق الرسمي الموحد وكافة أقسام المرحلة الأولى الستة', () => {
    expect(AR_STRINGS.app.name).toBe('RGA3 — راجع');
    expect(PHASE1_SECTIONS).toHaveLength(6);

    for (const section of PHASE1_SECTIONS) {
      expect(section.label.trim().length).toBeGreaterThan(0);
      expect(section.description.trim().length).toBeGreaterThan(0);
      expect(section.plannedTaskLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it('يتضمن مفاتيح غير فارغة للشاشة الرئيسية والإعدادات والتنبيهات ورسائل التخزين', () => {
    const groupsToCheck = [
      AR_STRINGS.common,
      AR_STRINGS.nav,
      AR_STRINGS.topBar,
      AR_STRINGS.alerts,
      AR_STRINGS.home,
      AR_STRINGS.db,
    ];

    for (const group of groupsToCheck) {
      for (const value of Object.values(group)) {
        expect(typeof value).toBe('string');
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }

    expect(AR_STRINGS.settings.dbConnected('rga3_database', 1)).toContain(
      'rga3_database',
    );
    expect(AR_STRINGS.storage.formatBytes(12, 'كيلوبايت')).toBe('12 كيلوبايت');
  });
});
