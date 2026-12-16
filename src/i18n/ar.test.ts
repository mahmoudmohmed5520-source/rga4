import {describe, expect, it} from 'vitest';
import {PHASE1_SECTIONS} from '@/src/domain/navigation';
import {AR_STRINGS} from './ar';

function assertAllStringsNonEmpty(node: unknown, path: string): number {
  if (typeof node === 'string') {
    expect(node.trim().length, `المفتاح الفارغ: ${path}`).toBeGreaterThan(0);
    return 1;
  }

  if (typeof node === 'function') {
    return 1;
  }

  if (node !== null && typeof node === 'object') {
    const entries = Object.entries(node);
    expect(entries.length, `كائن فارغ عند المسار: ${path}`).toBeGreaterThan(0);
    let count = 0;
    for (const [key, value] of entries) {
      count += assertAllStringsNonEmpty(value, `${path}.${key}`);
    }
    return count;
  }

  throw new Error(`نوع قيمة غير متوقع عند المسار ${path}: ${typeof node}`);
}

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

  it('يتحقق بشكل متكرر أن جميع مفاتيح القاموس ودوال التنسيق غير فارغة', () => {
    const totalCheckedKeys = assertAllStringsNonEmpty(AR_STRINGS, 'AR_STRINGS');
    expect(totalCheckedKeys).toBeGreaterThan(70);

    expect(
      AR_STRINGS.settings.dbConnected('rga3_database', 1).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.settings.weekStartDayFormatted('السبت', 6).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.storage.formatBytes(12, 'كيلوبايت').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.subjectStatsLine(2, 5, 1).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.subjectDeleteWarning('الفيزياء', 2, 5).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.unitDeleteWarning('الفصل الأول', 3).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.lessonDeleteWarning('قانون أوم').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.selectedSubjectHeader('الفيزياء').trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.curriculum.subjectProgressPercent(75).trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .settingsBannerLabel('Africa/Cairo', 'السبت')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .recurringDeleteWarning('فيزياء')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .weekRangeSummary('2026-12-12', '2026-12-18')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .modifyOccurrenceTitle('فيزياء', '2026-12-15')
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .oneOffAddedWithDate('مراجعة', 'الخميس 17 ديسمبر 2026', '2026-12-17', false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .oneOffAddedWithDate('مراجعة', 'الخميس 17 ديسمبر 2026', '2026-12-17', true)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .occurrenceModifiedWithDate('الأحد 13 ديسمبر 2026', '2026-12-13', false)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(
      AR_STRINGS.weeklySchedule
        .occurrenceModifiedWithDate('الأحد 20 ديسمبر 2026', '2026-12-20', true)
        .trim().length,
    ).toBeGreaterThan(0);
    expect(AR_STRINGS.settings.themeDarkOption.trim().length).toBeGreaterThan(0);
    expect(AR_STRINGS.settings.themeLightOption.trim().length).toBeGreaterThan(0);
  });
});
