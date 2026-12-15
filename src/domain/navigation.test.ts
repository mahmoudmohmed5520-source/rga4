import {describe, expect, it} from 'vitest';
import {getSectionMeta, PHASE1_SECTIONS} from './navigation';

describe('هيكل أقسام المرحلة الأولى (RGA3 — راجع)', () => {
  it('يحتوي على الأقسام الستة المعتمدة للمرحلة الأولى فقط', () => {
    const ids = PHASE1_SECTIONS.map((section) => section.id);
    expect(ids).toEqual([
      'home',
      'plan',
      'subjects',
      'tasks',
      'calendar',
      'settings',
    ]);
  });

  it('لا يتضمن أقسام المراحل اللاحقة مثل التركيز أو المراجعة العلمية', () => {
    const ids = PHASE1_SECTIONS.map((section) => section.id as string);
    expect(ids).not.toContain('focus');
    expect(ids).not.toContain('review');
    expect(ids).not.toContain('assistant');
  });

  it('يعيد بيانات القسم المطلوب بدقة عبر getSectionMeta', () => {
    expect(getSectionMeta('subjects').label).toBe('المواد والدروس');
    expect(getSectionMeta('calendar').label).toBe('التقويم');
  });
});
