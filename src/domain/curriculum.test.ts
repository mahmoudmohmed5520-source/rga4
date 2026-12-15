import {describe, expect, it} from 'vitest';
import {
  computeSubjectProgress,
  DEFAULT_LESSON_STATUS,
  LESSON_STATUSES,
  planSubjectCascadeDeletion,
  planUnitCascadeDeletion,
  validateLessonInput,
  validateStudentProfileInput,
  validateSubjectInput,
  validateUnitInput,
  type LessonRecord,
  type SubjectRecord,
  type UnitRecord,
} from './curriculum';

const sampleSubject: SubjectRecord = {
  id: 'sub-phys',
  name: 'الفيزياء',
  difficulty: 'hard',
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
};

const sampleOtherSubject: SubjectRecord = {
  id: 'sub-math',
  name: 'الرياضيات',
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
};

const sampleUnit: UnitRecord = {
  id: 'unit-1',
  subjectId: 'sub-phys',
  title: 'الفصل الأول: التيار الكهربي',
  order: 1,
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
};

describe('منطق الملف الدراسي والمواد والوحدات والدروس (المهمة 5)', () => {
  it('يتحقق من مدخلات الملف الدراسي والأهداف اليومية والأسبوعية', () => {
    const valid = validateStudentProfileInput({
      stage: '  المرحلة الثانوية ',
      grade: 'الصف الثالث الثانوي',
      educationSystem: 'عام',
      dailyTargetMinutes: 180,
      weeklyGoalHours: 20,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.value.stage).toBe('المرحلة الثانوية');
    }

    const invalid = validateStudentProfileInput({
      stage: '   ',
      grade: '',
      educationSystem: '',
      dailyTargetMinutes: 5,
      weeklyGoalHours: 0,
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.length).toBe(5);
    }
  });

  it('يرفض أسماء المواد الفارغة أو المكررة ويسمح بتعديل نفس المادة', () => {
    const emptyName = validateSubjectInput({name: '   '}, [sampleSubject]);
    expect(emptyName.ok).toBe(false);

    const duplicate = validateSubjectInput({name: ' الفيزياء '}, [sampleSubject]);
    expect(duplicate.ok).toBe(false);

    const editingSelf = validateSubjectInput(
      {name: 'الفيزياء', difficulty: 'medium'},
      [sampleSubject],
      'sub-phys',
    );
    expect(editingSelf.ok).toBe(true);
  });

  it('يتحقق من مدخلات الوحدة ويحسب الترتيب التلقائي', () => {
    const invalidSubject = validateUnitInput(
      {subjectId: 'missing', title: 'وحدة'},
      [sampleSubject],
      [sampleUnit],
    );
    expect(invalidSubject.ok).toBe(false);

    const validNextUnit = validateUnitInput(
      {subjectId: 'sub-phys', title: 'الفصل الثاني: المغناطيسية'},
      [sampleSubject],
      [sampleUnit],
    );
    expect(validNextUnit.ok).toBe(true);
    if (validNextUnit.ok) {
      expect(validNextUnit.value.order).toBe(2);
    }
  });

  it('يعيّن الحالة الافتراضية للدرس "لم يبدأ" ويتحقق من التاريخ YYYY-MM-DD والوقت الاختياري', () => {
    expect(DEFAULT_LESSON_STATUS).toBe('لم يبدأ');
    expect(LESSON_STATUSES).toHaveLength(7);

    const defaultLesson = validateLessonInput(
      {subjectId: 'sub-phys', unitId: 'unit-1', title: 'قانون أوم'},
      [sampleSubject],
      [sampleUnit],
    );
    expect(defaultLesson.ok).toBe(true);
    if (defaultLesson.ok) {
      expect(defaultLesson.value.status).toBe('لم يبدأ');
      expect(defaultLesson.value.targetDate).toBeUndefined();
      expect(defaultLesson.value.targetTime).toBeUndefined();
    }

    const timeWithoutDate = validateLessonInput(
      {subjectId: 'sub-phys', title: 'درس', targetTime: '14:30'},
      [sampleSubject],
      [sampleUnit],
    );
    expect(timeWithoutDate.ok).toBe(false);

    const badDate = validateLessonInput(
      {subjectId: 'sub-phys', title: 'درس', targetDate: '2026-02-30'},
      [sampleSubject],
      [sampleUnit],
    );
    expect(badDate.ok).toBe(false);

    const mismatchedUnit = validateLessonInput(
      {subjectId: 'sub-math', unitId: 'unit-1', title: 'التفاضل'},
      [sampleSubject, sampleOtherSubject],
      [sampleUnit],
    );
    expect(mismatchedUnit.ok).toBe(false);
  });

  it('يخطط الحذف المتسلسل: حذف مادة يشمل وحداتها وجميع دروسها دون المساس بمواد أخرى', () => {
    const units: UnitRecord[] = [
      sampleUnit,
      {
        id: 'unit-2',
        subjectId: 'sub-phys',
        title: 'الفصل الثاني',
        order: 2,
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
      {
        id: 'unit-math',
        subjectId: 'sub-math',
        title: 'التفاضل',
        order: 1,
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
    ];

    const lessons: LessonRecord[] = [
      {
        id: 'les-1',
        subjectId: 'sub-phys',
        unitId: 'unit-1',
        title: 'شدة التيار',
        status: 'لم يبدأ',
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
      {
        id: 'les-2',
        subjectId: 'sub-phys',
        title: 'مراجعة عامة بدون وحدة',
        status: 'مكتمل ومتقن',
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
      {
        id: 'les-math',
        subjectId: 'sub-math',
        unitId: 'unit-math',
        title: 'النهايات',
        status: 'لم يبدأ',
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
    ];

    const subjectPlan = planSubjectCascadeDeletion('sub-phys', units, lessons);
    expect(subjectPlan.unitIdsToDelete).toEqual(['unit-1', 'unit-2']);
    expect(subjectPlan.lessonIdsToDelete).toEqual(['les-1', 'les-2']);

    const unitPlan = planUnitCascadeDeletion('unit-1', lessons);
    expect(unitPlan.lessonIdsToDelete).toEqual(['les-1']);

    const progress = computeSubjectProgress(
      lessons.filter((l) => l.subjectId === 'sub-phys'),
    );
    expect(progress).toEqual({
      totalLessons: 2,
      masteredLessons: 1,
      completionPercent: 50,
    });
  });
});
