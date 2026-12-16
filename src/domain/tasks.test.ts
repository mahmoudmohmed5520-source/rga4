import {describe, expect, it} from 'vitest';
import type {TaskRecord} from '@/src/db/database';
import {
  LESSON_STATUSES,
  type LessonRecord,
  type SubjectRecord,
} from '@/src/domain/curriculum';
import {
  computeTasksSummary,
  DEFAULT_TASK_FILTERS,
  filterTasks,
  getLessonStatusIndex,
  getTaskDueDateState,
  hasActiveTaskFilters,
  isValidTaskStatus,
  isValidTaskType,
  resolveFiltersToRevealTask,
  sortTasksForDisplay,
  validatePostCompletionInput,
  validateTaskInput,
  type TaskFilterState,
} from '@/src/domain/tasks';
import {AR_STRINGS} from '@/src/i18n/ar';

const NOW_ISO = '2026-12-16T10:00:00.000Z';

const SUBJECTS: SubjectRecord[] = [
  {
    id: 'sub_phys',
    name: 'الفيزياء',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'sub_chem',
    name: 'الكيمياء',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

const LESSONS: LessonRecord[] = [
  {
    id: 'les_ohm',
    subjectId: 'sub_phys',
    title: 'قانون أوم',
    status: AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'les_chem1',
    subjectId: 'sub_chem',
    title: 'الروابط الكيميائية',
    status: AR_STRINGS.curriculum.lessonStatuses.notStarted,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

function makeTask(overrides: Partial<TaskRecord>): TaskRecord {
  return {
    id: 'tsk_1',
    title: 'مهمة افتراضية',
    type: 'task',
    status: 'pending',
    dueDate: '2026-12-16',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    ...overrides,
  };
}

describe('وحدة منطق المهام والواجبات والامتحانات (tasks.ts)', () => {
  it('تتحقق من الأنواع والحالات وفهرس حالات الدرس السبع المعتمدة', () => {
    expect(isValidTaskType('task')).toBe(true);
    expect(isValidTaskType('homework')).toBe(true);
    expect(isValidTaskType('exam')).toBe(true);
    expect(isValidTaskType('quiz')).toBe(false);

    expect(isValidTaskStatus('pending')).toBe(true);
    expect(isValidTaskStatus('completed')).toBe(true);
    expect(isValidTaskStatus('deferred')).toBe(true);
    expect(isValidTaskStatus('cancelled')).toBe(false);

    expect(LESSON_STATUSES).toHaveLength(7);
    expect(getLessonStatusIndex(LESSON_STATUSES[0])).toBe(0);
    expect(getLessonStatusIndex(LESSON_STATUSES[6])).toBe(6);
  });

  it('تتحقق من مدخلات المهمة وترفض العنوان الفارغ والنوع والربط غير الصالح وتستنتج المادة من الدرس عند غيابها', () => {
    const emptyTitle = validateTaskInput(
      {title: '   ', type: 'task', dueDate: '2026-12-16'},
      SUBJECTS,
      LESSONS,
    );
    expect(emptyTitle.ok).toBe(false);
    if (!emptyTitle.ok) {
      expect(emptyTitle.errors).toContain(
        AR_STRINGS.tasks.validation.titleRequired,
      );
    }

    const badType = validateTaskInput(
      {
        title: 'اختبار',
        type: 'unknown' as never,
        dueDate: '2026-12-16',
      },
      SUBJECTS,
      LESSONS,
    );
    expect(badType.ok).toBe(false);
    if (!badType.ok) {
      expect(badType.errors).toContain(AR_STRINGS.tasks.validation.invalidType);
    }

    const missingSubject = validateTaskInput(
      {
        title: 'واجب',
        type: 'homework',
        subjectId: 'sub_missing',
        dueDate: '2026-12-16',
      },
      SUBJECTS,
      LESSONS,
    );
    expect(missingSubject.ok).toBe(false);
    if (!missingSubject.ok) {
      expect(missingSubject.errors).toContain(
        AR_STRINGS.tasks.validation.subjectNotFound,
      );
    }

    const missingLesson = validateTaskInput(
      {
        title: 'واجب',
        type: 'homework',
        lessonId: 'les_missing',
        dueDate: '2026-12-16',
      },
      SUBJECTS,
      LESSONS,
    );
    expect(missingLesson.ok).toBe(false);
    if (!missingLesson.ok) {
      expect(missingLesson.errors).toContain(
        AR_STRINGS.tasks.validation.lessonNotFound,
      );
    }

    const mismatch = validateTaskInput(
      {
        title: 'واجب',
        type: 'homework',
        subjectId: 'sub_phys',
        lessonId: 'les_chem1',
        dueDate: '2026-12-16',
      },
      SUBJECTS,
      LESSONS,
    );
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) {
      expect(mismatch.errors).toContain(
        AR_STRINGS.tasks.validation.lessonSubjectMismatch,
      );
    }

    // استنتاج subjectId تلقائيًا عند تمرير lessonId فقط
    const derived = validateTaskInput(
      {
        title: '  حل مسائل أوم  ',
        type: 'homework',
        lessonId: 'les_ohm',
        dueDate: '2026-12-18',
        notes: '  من الكتاب الخارجي  ',
      },
      SUBJECTS,
      LESSONS,
    );
    expect(derived.ok).toBe(true);
    if (derived.ok) {
      expect(derived.value.title).toBe('حل مسائل أوم');
      expect(derived.value.subjectId).toBe('sub_phys');
      expect(derived.value.lessonId).toBe('les_ohm');
      expect(derived.value.dueDate).toBe('2026-12-18');
      expect(derived.value.dueTime).toBeUndefined();
      expect(derived.value.notes).toBe('من الكتاب الخارجي');
    }
  });

  it('تطبق قاعدة التاريخ YYYY-MM-DD وتربط الوقت بالتاريخ وترفض فجوة التوقيت الصيفي حسب المنطقة الزمنية', () => {
    const missingDateWithTime = validateTaskInput(
      {title: 'مراجعة', type: 'task', dueDate: '', dueTime: '14:00'},
      SUBJECTS,
      LESSONS,
    );
    expect(missingDateWithTime.ok).toBe(false);
    if (!missingDateWithTime.ok) {
      expect(missingDateWithTime.errors).not.toContain(
        AR_STRINGS.tasks.validation.dueDateRequired,
      );
      expect(missingDateWithTime.errors).toContain(
        AR_STRINGS.tasks.validation.timeWithoutDate,
      );
    }

    // السماح بالتاريخ الفارغ للمهمة والواجب فقط
    for (const allowedType of ['task', 'homework'] as const) {
      const undated = validateTaskInput(
        {title: 'عنصر بلا موعد', type: allowedType, dueDate: '   '},
        SUBJECTS,
        LESSONS,
      );
      expect(undated.ok).toBe(true);
      if (undated.ok) {
        expect(undated.value.dueDate).toBeUndefined();
        expect(undated.value.dueTime).toBeUndefined();
      }
    }

    const undatedOmitted = validateTaskInput(
      {title: 'مهمة بدون خاصية التاريخ', type: 'task'},
      SUBJECTS,
      LESSONS,
    );
    expect(undatedOmitted.ok).toBe(true);
    if (undatedOmitted.ok) {
      expect(undatedOmitted.value.dueDate).toBeUndefined();
    }

    // الامتحان يبقى تاريخه إلزاميًا
    for (const emptyExamDate of [undefined, '', '   ']) {
      const missingExamDate = validateTaskInput(
        {title: 'امتحان الفيزياء', type: 'exam', dueDate: emptyExamDate},
        SUBJECTS,
        LESSONS,
      );
      expect(missingExamDate.ok).toBe(false);
      if (!missingExamDate.ok) {
        expect(missingExamDate.errors).toContain(
          AR_STRINGS.tasks.validation.dueDateRequired,
        );
      }
    }

    const invalidDate = validateTaskInput(
      {title: 'مراجعة', type: 'task', dueDate: '2026-02-30'},
      SUBJECTS,
      LESSONS,
    );
    expect(invalidDate.ok).toBe(false);
    if (!invalidDate.ok) {
      expect(invalidDate.errors).toContain(
        AR_STRINGS.tasks.validation.invalidDueDate,
      );
    }

    const invalidTime = validateTaskInput(
      {title: 'مراجعة', type: 'task', dueDate: '2026-12-16', dueTime: '25:00'},
      SUBJECTS,
      LESSONS,
    );
    expect(invalidTime.ok).toBe(false);
    if (!invalidTime.ok) {
      expect(invalidTime.errors).toContain(
        AR_STRINGS.tasks.validation.invalidDueTime,
      );
    }

    // بدء التوقيت الصيفي في مصر 2026-04-24: 00:30 غير موجود محليًا
    const dstGapCairo = validateTaskInput(
      {title: 'امتحان تجريبي', type: 'exam', dueDate: '2026-04-24', dueTime: '00:30'},
      SUBJECTS,
      LESSONS,
      'Africa/Cairo',
    );
    expect(dstGapCairo.ok).toBe(false);
    if (!dstGapCairo.ok) {
      expect(dstGapCairo.errors).toContain(
        AR_STRINGS.tasks.validation.nonExistentDstTime,
      );
    }

    // نفس التاريخ والساعة مسموح بهما في Asia/Riyadh لعدم وجود انتقال صيفي
    const sameTimeRiyadh = validateTaskInput(
      {title: 'امتحان تجريبي', type: 'exam', dueDate: '2026-04-24', dueTime: '00:30'},
      SUBJECTS,
      LESSONS,
      'Asia/Riyadh',
    );
    expect(sameTimeRiyadh.ok).toBe(true);

    // الوقت التقديري يجب أن يكون عددًا صحيحًا بين 1 و600
    for (const badEstimate of [0, -10, 601, 45.5, Number.NaN]) {
      const res = validateTaskInput(
        {
          title: 'مهمة',
          type: 'task',
          dueDate: '2026-12-16',
          estimatedMinutes: badEstimate,
        },
        SUBJECTS,
        LESSONS,
      );
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.errors).toContain(
          AR_STRINGS.tasks.validation.invalidEstimatedMinutes,
        );
      }
    }

    const validEstimate = validateTaskInput(
      {
        title: 'مهمة',
        type: 'task',
        dueDate: '2026-12-16',
        dueTime: '16:30',
        estimatedMinutes: 600,
      },
      SUBJECTS,
      LESSONS,
    );
    expect(validEstimate.ok).toBe(true);
  });

  it('تتحقق من مدخلات ما بعد الإتمام وتشترط حالة الدرس عند وجود درس مرتبط دون ترقية تلقائية', () => {
    for (const badMinutes of [0, -5, 1441, 30.5, Number.NaN]) {
      const res = validatePostCompletionInput(
        {actualMinutes: badMinutes},
        false,
      );
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.errors).toContain(
          AR_STRINGS.tasks.validation.actualMinutesInvalid,
        );
      }
    }

    const missingLessonStatus = validatePostCompletionInput(
      {actualMinutes: 35},
      true,
    );
    expect(missingLessonStatus.ok).toBe(false);
    if (!missingLessonStatus.ok) {
      expect(missingLessonStatus.errors).toContain(
        AR_STRINGS.tasks.validation.lessonStatusRequired,
      );
    }

    const invalidLessonStatus = validatePostCompletionInput(
      {actualMinutes: 35, lessonStatusAfter: 'حالة غير موجودة' as never},
      true,
    );
    expect(invalidLessonStatus.ok).toBe(false);
    if (!invalidLessonStatus.ok) {
      expect(invalidLessonStatus.errors).toContain(
        AR_STRINGS.tasks.validation.invalidLessonStatus,
      );
    }

    const validWithLesson = validatePostCompletionInput(
      {
        actualMinutes: 45,
        lessonStatusAfter: AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
        understood: true,
        neededReexplanation: false,
        wroteNotes: true,
        solvedExercises: true,
        needsReview: true,
        unclearPoint: '  حساب المقاومة الداخلية  ',
      },
      true,
    );
    expect(validWithLesson.ok).toBe(true);
    if (validWithLesson.ok) {
      expect(validWithLesson.value.actualMinutes).toBe(45);
      expect(validWithLesson.value.lessonStatusAfter).toBe(
        AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
      );
      expect(validWithLesson.value.lessonStatusAfter).not.toBe(
        AR_STRINGS.curriculum.lessonStatuses.mastered,
      );
      expect(validWithLesson.value.unclearPoint).toBe('حساب المقاومة الداخلية');
    }

    // مهمة عامة بدون درس مرتبط
    const validWithoutLesson = validatePostCompletionInput(
      {actualMinutes: 20, unclearPoint: '   '},
      false,
    );
    expect(validWithoutLesson.ok).toBe(true);
    if (validWithoutLesson.ok) {
      expect(validWithoutLesson.value.lessonStatusAfter).toBeUndefined();
      expect(validWithoutLesson.value.unclearPoint).toBeUndefined();
    }

    // عند عدم وجود درس مرتبط (أو حذفه قبل الحفظ) لا تُحفظ حالة درس وهمية
    const unlinkedWithStaleStatus = validatePostCompletionInput(
      {
        actualMinutes: 35,
        lessonStatusAfter: AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
      },
      false,
    );
    expect(unlinkedWithStaleStatus.ok).toBe(true);
    if (unlinkedWithStaleStatus.ok) {
      expect(unlinkedWithStaleStatus.value.lessonStatusAfter).toBeUndefined();
    }
  });

  it('ترتب المهام زمنيًا بسيطًا للعرض وتصفيها وتكشف العنصر بإلغاء الأبعاد المتعارضة فقط', () => {
    const t1 = makeTask({
      id: 't1',
      dueDate: '2026-12-17',
      dueTime: '09:00',
      type: 'exam',
      status: 'pending',
      subjectId: 'sub_phys',
      createdAt: '2026-12-16T08:00:00.000Z',
    });
    const t2 = makeTask({
      id: 't2',
      dueDate: '2026-12-16',
      type: 'task',
      status: 'completed',
      subjectId: 'sub_phys',
      createdAt: '2026-12-16T07:00:00.000Z',
    });
    const t3 = makeTask({
      id: 't3',
      dueDate: '2026-12-16',
      dueTime: '14:00',
      type: 'homework',
      status: 'deferred',
      subjectId: 'sub_chem',
      createdAt: '2026-12-16T09:00:00.000Z',
    });
    const t4 = makeTask({
      id: 't4',
      dueDate: '2026-12-16',
      type: 'task',
      status: 'pending',
      createdAt: '2026-12-16T06:00:00.000Z',
    });

    const sorted = sortTasksForDisplay([t1, t2, t3, t4]);
    expect(sorted.map((t) => t.id)).toEqual(['t3', 't4', 't2', 't1']);

    expect(hasActiveTaskFilters(DEFAULT_TASK_FILTERS)).toBe(false);
    const activeFilters: TaskFilterState = {
      type: 'exam',
      status: 'pending',
      subjectId: 'sub_phys',
    };
    expect(hasActiveTaskFilters(activeFilters)).toBe(true);
    expect(filterTasks([t1, t2, t3, t4], activeFilters).map((t) => t.id)).toEqual(
      ['t1'],
    );

    // عند إضافة واجب قيد الانتظار لنفس المادة: يُلغى فلتر النوع فقط ويُحافظ على الحالة والمادة
    const reveal = resolveFiltersToRevealTask(activeFilters, {
      type: 'homework',
      status: 'pending',
      subjectId: 'sub_phys',
    });
    expect(reveal.filtersAdjusted).toBe(true);
    expect(reveal.filters).toEqual({
      type: 'all',
      status: 'pending',
      subjectId: 'sub_phys',
    });

    // عند تطابق المهمة مع التصفية الحالية لا يتغير شيء
    const unchanged = resolveFiltersToRevealTask(activeFilters, {
      type: 'exam',
      status: 'pending',
      subjectId: 'sub_phys',
    });
    expect(unchanged.filtersAdjusted).toBe(false);
    expect(unchanged.filters).toEqual(activeFilters);

    expect(computeTasksSummary([t1, t2, t3, t4])).toEqual({
      total: 4,
      pending: 2,
      completed: 1,
      deferred: 1,
      examsCount: 1,
    });

    expect(
      getTaskDueDateState({dueDate: '2026-12-10', status: 'completed'}, '2026-12-16'),
    ).toBe('completed');
    expect(
      getTaskDueDateState({dueDate: '2026-12-15', status: 'pending'}, '2026-12-16'),
    ).toBe('overdue');
    expect(
      getTaskDueDateState({dueDate: '2026-12-16', status: 'pending'}, '2026-12-16'),
    ).toBe('today');
    expect(
      getTaskDueDateState({dueDate: '2026-12-20', status: 'deferred'}, '2026-12-16'),
    ).toBe('upcoming');
    expect(
      getTaskDueDateState({dueDate: undefined, status: 'pending'}, '2026-12-16'),
    ).toBe('undated');
    expect(
      getTaskDueDateState({dueDate: undefined, status: 'deferred'}, '2026-12-16'),
    ).toBe('undated');
    expect(
      getTaskDueDateState({dueDate: undefined, status: 'completed'}, '2026-12-16'),
    ).toBe('completed');

    // المهام بلا تاريخ تأتي دائمًا بعد كل المهام المؤرخة (حتى لو أُنشئت أقدم) وتُصفّى بنفس الطريقة
    const uEarly = makeTask({
      id: 'u_early',
      dueDate: undefined,
      type: 'homework',
      status: 'pending',
      subjectId: 'sub_phys',
      createdAt: '2026-12-10T08:00:00.000Z',
    });
    const uLate = makeTask({
      id: 'u_late',
      dueDate: undefined,
      type: 'task',
      status: 'pending',
      subjectId: 'sub_chem',
      createdAt: '2026-12-19T08:00:00.000Z',
    });
    expect(
      sortTasksForDisplay([uLate, t1, uEarly, t3]).map((t) => t.id),
    ).toEqual(['t3', 't1', 'u_early', 'u_late']);
    expect(
      filterTasks([uLate, t1, uEarly, t3], {
        type: 'homework',
        status: 'pending',
        subjectId: 'sub_phys',
      }).map((t) => t.id),
    ).toEqual(['u_early']);
  });
});
