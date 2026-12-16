// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  createLesson,
  createSubject,
  updateLessonStatus,
} from '@/src/db/curriculumStore';
import {
  APP_SETTING_KEYS,
  db,
  initializeDatabase,
  type LessonRecord,
  type TaskRecord,
} from '@/src/db/database';
import {AR_STRINGS} from '@/src/i18n/ar';
import {CurriculumSection} from './CurriculumSection';
import {TaskCompletionForm} from './TaskCompletionForm';
import {TasksSection} from './TasksSection';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

function setNativeInputValue(
  element: HTMLInputElement | HTMLSelectElement,
  value: string,
) {
  const prototype =
    element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  descriptor?.set?.call(element, value);
  element.dispatchEvent(new Event('input', {bubbles: true}));
  element.dispatchEvent(new Event('change', {bubbles: true}));
}

async function flushAsync(rounds = 8) {
  for (let i = 0; i < rounds; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
}

describe('اختبارات تكامل واجهة المهام والواجبات والامتحانات (TasksSection)', () => {
  let container: HTMLDivElement;
  let root: Root;
  let subjectId: string;
  let lessonId: string;

  beforeEach(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers({
      now: new Date('2026-12-16T10:00:00Z'),
      toFake: ['Date'],
    });

    db.close();
    await db.delete();
    await initializeDatabase(db);

    const sub = await createSubject({name: 'الفيزياء'}, db);
    if (!sub.ok) throw new Error('تعذر إنشاء مادة الفيزياء للاختبار');
    subjectId = sub.data.id;

    const les = await createLesson(
      {subjectId, title: 'قانون أوم'},
      db,
    );
    if (!les.ok) throw new Error('تعذر إنشاء درس قانون أوم للاختبار');
    lessonId = les.data.id;

    const statusRes = await updateLessonStatus(
      lessonId,
      AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
      db,
    );
    if (!statusRes.ok) throw new Error('تعذر ضبط حالة الدرس الابتدائية');

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    await act(async () => {
      root.unmount();
    });
    container.remove();
    db.close();
    await db.delete();
  });

  async function mountSection() {
    await act(async () => {
      root.render(<TasksSection />);
    });
    await flushAsync(10);
  }

  function findButtonByText(text: string, scope: ParentNode = container) {
    return Array.from(scope.querySelectorAll('button')).find((btn) =>
      btn.textContent?.trim().includes(text),
    );
  }

  function findExactButton(text: string, scope: ParentNode = container) {
    return Array.from(scope.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === text,
    );
  }

  async function addTaskViaForm(options: {
    title: string;
    type?: 'task' | 'homework' | 'exam';
    selectSubject?: boolean;
    selectLesson?: boolean;
    dueDate?: string;
    dueTime?: string;
    estimatedMinutes?: string;
  }) {
    const titleInput =
      container.querySelector<HTMLInputElement>('#task-title')!;
    const form = titleInput.closest('form')!;

    if (options.type) {
      const typeBtn = findExactButton(AR_STRINGS.tasks.types[options.type], form);
      expect(typeBtn).toBeDefined();
      await act(async () => {
        typeBtn!.click();
      });
    }

    await act(async () => {
      setNativeInputValue(titleInput, options.title);
    });

    if (options.selectSubject) {
      const subjectSelect =
        form.querySelector<HTMLSelectElement>('#task-subject')!;
      await act(async () => {
        setNativeInputValue(subjectSelect, subjectId);
      });
      await flushAsync(2);
    }

    if (options.selectLesson) {
      const lessonSelect =
        form.querySelector<HTMLSelectElement>('#task-lesson')!;
      await act(async () => {
        setNativeInputValue(lessonSelect, lessonId);
      });
    }

    if (options.dueDate !== undefined) {
      const dateInput = form.querySelector<HTMLInputElement>('#task-due-date')!;
      await act(async () => {
        setNativeInputValue(dateInput, options.dueDate!);
      });
    }

    if (options.dueTime !== undefined) {
      const timeInput = form.querySelector<HTMLInputElement>('#task-due-time')!;
      await act(async () => {
        setNativeInputValue(timeInput, options.dueTime!);
      });
    }

    if (options.estimatedMinutes !== undefined) {
      const estInput = form.querySelector<HTMLInputElement>(
        '#task-estimated-minutes',
      )!;
      await act(async () => {
        setNativeInputValue(estInput, options.estimatedMinutes!);
      });
    }

    await act(async () => {
      form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    });
    await flushAsync(10);
  }

  it('يستخدم DateOnlyInput دون أي <input type="date"> ويطبّع الأرقام العربية ويعطّل حقل الساعة عند مسح التاريخ', async () => {
    await mountSection();

    expect(container.querySelectorAll('input[type="date"]')).toHaveLength(0);

    const dateInput =
      container.querySelector<HTMLInputElement>('#task-due-date')!;
    const timeInput =
      container.querySelector<HTMLInputElement>('#task-due-time')!;
    expect(dateInput.type).toBe('text');
    expect(dateInput.getAttribute('dir')).toBe('ltr');
    expect(dateInput.getAttribute('placeholder')).toBe('YYYY-MM-DD');
    expect(dateInput.value).toBe('2026-12-16');
    expect(timeInput.disabled).toBe(false);

    await act(async () => {
      setNativeInputValue(dateInput, '٢٠٢٦-١٢-٢٠');
    });
    expect(dateInput.value).toBe('2026-12-20');

    await act(async () => {
      setNativeInputValue(dateInput, '');
    });
    expect(timeInput.disabled).toBe(true);
    expect(timeInput.value).toBe('');
  });

  it('يضيف مهمة مرتبطة بمادة ودرس وتظهر فورًا برسالة نجاح، ويعدّل التصفية المتعارضة تلقائيًا عند إضافة واجب جديد', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مذاكرة ملخص قانون أوم',
      type: 'task',
      selectSubject: true,
      selectLesson: true,
      dueDate: '2026-12-16',
      estimatedMinutes: '30',
    });

    expect(container.textContent).toContain('مذاكرة ملخص قانون أوم');
    expect(container.textContent).toContain('2026-12-16');
    expect(container.textContent).toContain('الفيزياء');
    expect(container.textContent).toContain('قانون أوم');

    const stored = await db.tasks.toArray();
    expect(stored).toHaveLength(1);
    expect(stored[0].subjectId).toBe(subjectId);
    expect(stored[0].lessonId).toBe(lessonId);
    expect(stored[0].dueTime).toBeUndefined();

    // تفعيل تصفية "امتحان" لإخفاء المهمة الحالية
    const typeFilter =
      container.querySelector<HTMLSelectElement>('#filter-task-type')!;
    await act(async () => {
      setNativeInputValue(typeFilter, 'exam');
    });
    expect(container.querySelectorAll('[data-task-id]')).toHaveLength(0);

    // إضافة "واجب" -> يجب إعادة ضبط بُعد النوع فقط ليظهر فورًا مع ذكر تعديل التصفية
    await addTaskViaForm({
      title: 'واجب المسائل المتنوعة',
      type: 'homework',
      dueDate: '2026-12-18',
    });

    expect(typeFilter.value).toBe('all');
    expect(container.textContent).toContain('واجب المسائل المتنوعة');
    expect(container.textContent).toContain('عُدّلت التصفية تلقائيًا');
  });

  it('يعدّل مهمة قائمة ويحفظ العنوان والساعة الجديدة في Dexie مع رسالة نجاح فورية', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'عنوان قديم للمهمة',
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    const editBtn = findExactButton(AR_STRINGS.tasks.list.editAction, card)!;
    await act(async () => {
      editBtn.click();
    });
    await flushAsync(4);

    const titleInput =
      container.querySelector<HTMLInputElement>('#task-title')!;
    const timeInput =
      container.querySelector<HTMLInputElement>('#task-due-time')!;
    const form = titleInput.closest('form')!;
    expect(titleInput.value).toBe('عنوان قديم للمهمة');

    await act(async () => {
      setNativeInputValue(titleInput, 'عنوان محدّث للمهمة');
      setNativeInputValue(timeInput, '14:30');
    });
    await act(async () => {
      form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    });
    await flushAsync(10);

    expect(container.textContent).toContain('عنوان محدّث للمهمة');
    expect(container.textContent).toContain('14:30');
    expect(container.textContent).toContain('تم حفظ تعديل');

    const stored = await db.tasks.toArray();
    expect(stored[0].title).toBe('عنوان محدّث للمهمة');
    expect(stored[0].dueTime).toBe('14:30');
  });

  it('يفتح نموذج المتابعة داخل بطاقة المهمة دون ترقية تلقائية إلى مكتمل ومتقن، ويتحقق من الوقت، ويحفظ performanceLogs', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'حل تدريبات قانون أوم',
      type: 'homework',
      selectSubject: true,
      selectLesson: true,
      dueDate: '2026-12-16',
      estimatedMinutes: '40',
    });

    const card = container.querySelector('[data-task-id]')!;
    const completeBtn = findButtonByText(
      AR_STRINGS.tasks.list.completeAction,
      card,
    )!;

    await act(async () => {
      completeBtn.click();
    });
    await flushAsync(4);

    expect(completeBtn.getAttribute('aria-expanded')).toBe('true');
    const inlineForm = card.querySelector('form');
    expect(inlineForm).not.toBeNull();

    // التحقق أن حالة الدرس الافتراضية هي الحالية (تمت مشاهدة المحاضرة) وليست مكتمل ومتقن
    const statusSelect = inlineForm!.querySelector<HTMLSelectElement>(
      '[data-field="lesson-status-after"]',
    )!;
    expect(statusSelect.value).toBe(
      AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
    );
    expect(statusSelect.value).not.toBe(
      AR_STRINGS.curriculum.lessonStatuses.mastered,
    );

    // إرسال بدون إدخال الوقت الفعلي -> خطأ واضح role="alert"
    await act(async () => {
      inlineForm!.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(6);
    expect(inlineForm!.querySelector('[role="alert"]')?.textContent).toContain(
      AR_STRINGS.tasks.validation.actualMinutesInvalid,
    );

    // ملء الوقت الفعلي وحالة الدرس المختارة وأسئلة المتابعة
    const minutesInput = inlineForm!.querySelector<HTMLInputElement>(
      '[data-field="actual-minutes"]',
    )!;
    const unclearInput = inlineForm!.querySelector<HTMLInputElement>(
      '[data-field="unclear-point"]',
    )!;
    await act(async () => {
      setNativeInputValue(minutesInput, '42');
      setNativeInputValue(
        statusSelect,
        AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
      );
      inlineForm!
        .querySelector<HTMLButtonElement>(
          '[data-question="understood"][data-answer="yes"]',
        )!
        .click();
      inlineForm!
        .querySelector<HTMLButtonElement>(
          '[data-question="solvedExercises"][data-answer="yes"]',
        )!
        .click();
      inlineForm!
        .querySelector<HTMLButtonElement>(
          '[data-question="needsReview"][data-answer="yes"]',
        )!
        .click();
      setNativeInputValue(unclearInput, 'المقاومة الداخلية');
    });

    await act(async () => {
      inlineForm!.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    const updatedCard = container.querySelector('[data-task-id]')!;
    expect(updatedCard.getAttribute('data-task-status')).toBe('completed');

    const updatedLesson = await db.lessons.get(lessonId);
    expect(updatedLesson?.status).toBe(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );
    expect(updatedLesson?.status).not.toBe(
      AR_STRINGS.curriculum.lessonStatuses.mastered,
    );

    const logs = await db.performanceLogs.toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      subjectId,
      lessonId,
      logDate: '2026-12-16',
      actualMinutes: 42,
      lessonStatusAfter: AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
      understood: true,
      solvedExercises: true,
      needsReview: true,
      unclearPoint: 'المقاومة الداخلية',
    });

    const logsSection = container.querySelector(
      '[data-section="performance-logs"]',
    )!;
    expect(logsSection.textContent).toContain('42');
    expect(logsSection.textContent).toContain('المقاومة الداخلية');
  });

  it('يدعم تغيير حالة الدرس السريع وتأجيل المهمة وإعادتها للانتظار وبقاء البيانات بعد إعادة التحميل (F5)', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مراجعة سريعة لقانون أوم',
      selectSubject: true,
      selectLesson: true,
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    const quickStatus = card.querySelector<HTMLSelectElement>('select')!;
    await act(async () => {
      setNativeInputValue(
        quickStatus,
        AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
      );
    });
    await flushAsync(10);
    expect((await db.lessons.get(lessonId))?.status).toBe(
      AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
    );

    // تأجيل ثم إعادة للانتظار
    await act(async () => {
      findExactButton(AR_STRINGS.tasks.list.deferAction, card)!.click();
    });
    await flushAsync(10);
    expect(
      container.querySelector('[data-task-id]')?.getAttribute('data-task-status'),
    ).toBe('deferred');

    await act(async () => {
      findExactButton(
        AR_STRINGS.tasks.list.reopenAction,
        container.querySelector('[data-task-id]')!,
      )!.click();
    });
    await flushAsync(10);
    expect(
      container.querySelector('[data-task-id]')?.getAttribute('data-task-status'),
    ).toBe('pending');

    // محاكاة F5: إزالة المكوّن وإعادة تركيبه
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();

    expect(container.textContent).toContain('مراجعة سريعة لقانون أوم');
    expect(
      container.querySelector('[data-task-id]')?.querySelector('select')?.value,
    ).toBe(AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood);
  });

  it('يحذف مهمة بتأكيد مضمّن مع الإبقاء على سجل الأداء السابق محفوظًا بعنوان بديل واضح', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مهمة ستُحذف بعد الإتمام',
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    await act(async () => {
      findButtonByText(AR_STRINGS.tasks.list.completeAction, card)!.click();
    });
    await flushAsync(4);
    const inlineForm = card.querySelector('form')!;
    await act(async () => {
      setNativeInputValue(
        inlineForm.querySelector<HTMLInputElement>(
          '[data-field="actual-minutes"]',
        )!,
        '25',
      );
    });
    await act(async () => {
      inlineForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    // فتح تأكيد الحذف ثم تأكيده
    const completedCard = container.querySelector('[data-task-id]')!;
    await act(async () => {
      findExactButton(AR_STRINGS.tasks.list.deleteAction, completedCard)!.click();
    });
    await flushAsync(4);
    await act(async () => {
      findExactButton(AR_STRINGS.common.confirmDelete, completedCard)!.click();
    });
    await flushAsync(10);

    expect(await db.tasks.count()).toBe(0);
    expect(await db.performanceLogs.count()).toBe(1);
    const logsSection = container.querySelector(
      '[data-section="performance-logs"]',
    )!;
    expect(logsSection.textContent).toContain(
      AR_STRINGS.tasks.logs.deletedTaskFallback,
    );
    expect(logsSection.textContent).toContain('25');
  });

  it('لا يفشل بصمت: يعرض رسالة خطأ role="alert" عند فشل الإضافة أو فشل الحذف في IndexedDB', async () => {
    await mountSection();

    vi.spyOn(db.tasks, 'add').mockRejectedValueOnce(
      new Error('Simulated add failure'),
    );
    await addTaskViaForm({
      title: 'مهمة تفشل إضافتها',
      dueDate: '2026-12-16',
    });

    const form = container.querySelector('#task-title')!.closest('form')!;
    expect(form.querySelector('[role="alert"]')).not.toBeNull();
    expect(await db.tasks.count()).toBe(0);

    // إضافة ناجحة ثم محاكاة فشل الحذف
    await addTaskViaForm({
      title: 'مهمة يفشل حذفها',
      dueDate: '2026-12-16',
    });
    const card = container.querySelector('[data-task-id]')!;
    vi.spyOn(db.tasks, 'delete').mockRejectedValueOnce(
      new Error('Simulated delete failure'),
    );
    await act(async () => {
      findExactButton(AR_STRINGS.tasks.list.deleteAction, card)!.click();
    });
    await flushAsync(4);
    await act(async () => {
      findExactButton(AR_STRINGS.common.confirmDelete, card)!.click();
    });
    await flushAsync(10);

    const listAlert = container.querySelector('[role="alert"]');
    expect(listAlert).not.toBeNull();
    expect(listAlert?.textContent?.trim().length).toBeGreaterThan(0);
    expect(await db.tasks.count()).toBe(1);
  });

  it('يعرض بطاقة «اقتراح البدء الآن» بسبب عربي من سطر واحد، ويبدّل الجلسة الحالية فقط دون تسجيل تقصير أو تعديل القاعدة', async () => {
    await mountSection();

    // اليوم في الاختبار 2026-12-16 -> امتحان الفيزياء 2026-12-18 بعد يومين
    await addTaskViaForm({
      title: 'واجب خفيف للأسبوع القادم',
      type: 'homework',
      dueDate: '2026-12-22',
    });
    await addTaskViaForm({
      title: 'امتحان الفيزياء',
      type: 'exam',
      selectSubject: true,
      dueDate: '2026-12-18',
    });

    const prioritySection = container.querySelector(
      '[data-section="priority-focus"]',
    )!;
    expect(prioritySection).not.toBeNull();

    const currentSlot = prioritySection.querySelector(
      '[data-priority-slot="current"]',
    )!;
    const nextSlot = prioritySection.querySelector(
      '[data-priority-slot="next"]',
    )!;
    expect(currentSlot.textContent).toContain('امتحان الفيزياء');
    expect(
      currentSlot.querySelector('[data-priority-reason="current"]')?.textContent,
    ).toBe('لأن امتحان الفيزياء بعد يومين.');
    expect(nextSlot.textContent).toContain('واجب خفيف للأسبوع القادم');

    // الضغط على «سأبدأ بالمهمة التالية»
    const swapBtn = findExactButton(
      AR_STRINGS.planning.swapToNextButton,
      prioritySection,
    )!;
    expect(swapBtn).toBeDefined();
    await act(async () => {
      swapBtn.click();
    });
    await flushAsync(4);

    expect(
      prioritySection.querySelector('[data-priority-slot="current"]')
        ?.textContent,
    ).toContain('واجب خفيف للأسبوع القادم');
    expect(
      prioritySection.querySelector('[data-priority-slot="next"]')?.textContent,
    ).toContain('امتحان الفيزياء');
    expect(prioritySection.querySelector('[role="status"]')?.textContent).toContain(
      'واجب خفيف للأسبوع القادم',
    );

    // لم يُسجّل أي تأجيل أو سجل أداء في IndexedDB
    const storedTasks = await db.tasks.toArray();
    expect(storedTasks.every((t) => (t.deferCount ?? 0) === 0)).toBe(true);
    expect(await db.performanceLogs.count()).toBe(0);

    // زر «العودة للترتيب المقترح» يعيد الترتيب فورًا
    const restoreBtn = findExactButton(
      AR_STRINGS.planning.restoreSuggestedButton,
      prioritySection,
    )!;
    await act(async () => {
      restoreBtn.click();
    });
    await flushAsync(4);
    expect(
      prioritySection.querySelector('[data-priority-slot="current"]')
        ?.textContent,
    ).toContain('امتحان الفيزياء');

    // تبديل ثم محاكاة F5 (إزالة المكوّن وإعادة تركيبه) -> يعود للترتيب المقترح تلقائيًا
    await act(async () => {
      findExactButton(
        AR_STRINGS.planning.swapToNextButton,
        prioritySection,
      )!.click();
    });
    await flushAsync(4);

    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();

    expect(
      container.querySelector(
        '[data-section="priority-focus"] [data-priority-slot="current"]',
      )?.textContent,
    ).toContain('امتحان الفيزياء');
  });

  it('يزيد عدّاد التأجيل تلقائيًا ويعرض «تأجلت مرتين» بعد التأجيل ثم الإعادة ثم التأجيل', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مهمة مؤجلة متكررة',
      dueDate: '2026-12-16',
    });

    const getCard = () => container.querySelector('[data-task-id]')!;

    await act(async () => {
      findExactButton(AR_STRINGS.tasks.list.deferAction, getCard())!.click();
    });
    await flushAsync(8);
    expect(getCard().textContent).toContain('تأجلت مرة');

    await act(async () => {
      findExactButton(AR_STRINGS.tasks.list.reopenAction, getCard())!.click();
    });
    await flushAsync(8);

    await act(async () => {
      findExactButton(AR_STRINGS.tasks.list.deferAction, getCard())!.click();
    });
    await flushAsync(8);
    expect(getCard().textContent).toContain('تأجلت مرتين');

    const [saved] = await db.tasks.toArray();
    expect(saved.deferCount).toBe(2);
  });

  it('يسمح بإنشاء مهمة وواجب بلا تاريخ، يعرضهما بعد المهام المؤرخة بعلامة «بلا موعد» ويبقيان بعد F5، ويرفض الامتحان بلا تاريخ', async () => {
    await mountSection();

    // 1. إضافة مهمة بلا تاريخ أولًا (بمسح خانة التاريخ)
    await addTaskViaForm({
      title: 'تلخيص إضافي بلا موعد',
      type: 'task',
      dueDate: '',
    });

    // تقديم ساعة الاختبار الوهمية دقيقة لضمان اختلاف createdAt وترتيب حتمي
    vi.setSystemTime(new Date('2026-12-16T10:01:00Z'));

    // 2. إضافة واجب بلا تاريخ ومربوط بمادة الفيزياء
    await addTaskViaForm({
      title: 'واجب مفتوح بلا موعد',
      type: 'homework',
      selectSubject: true,
      dueDate: '',
    });

    // 3. إضافة مهمة مؤرخة بعدها للتحقق من أنها تسبق المهام بلا تاريخ في العرض
    await addTaskViaForm({
      title: 'مراجعة مؤرخة الأسبوع القادم',
      type: 'task',
      dueDate: '2026-12-22',
    });

    const getOrderedCards = () =>
      Array.from(container.querySelectorAll<HTMLLIElement>('[data-task-id]'));

    const cards = getOrderedCards();
    expect(cards).toHaveLength(3);
    expect(cards[0].textContent).toContain('مراجعة مؤرخة الأسبوع القادم');
    expect(cards[1].textContent).toContain('تلخيص إضافي بلا موعد');
    expect(cards[1].getAttribute('data-task-due-state')).toBe('undated');
    const indicator = cards[1].querySelector('[data-undated-indicator="true"]')!;
    expect(indicator).not.toBeNull();
    expect(indicator.textContent).toContain(AR_STRINGS.tasks.list.undatedLabel);
    expect(indicator.querySelector('svg')).not.toBeNull();
    expect(cards[2].textContent).toContain('واجب مفتوح بلا موعد');

    // بطاقة اقتراح البدء الآن تعرض المؤرخة أولًا وغير المؤرخة تالية مع علامة «بلا موعد»
    const prioritySection = container.querySelector(
      '[data-section="priority-focus"]',
    )!;
    expect(
      prioritySection.querySelector('[data-priority-slot="current"]')
        ?.textContent,
    ).toContain('مراجعة مؤرخة الأسبوع القادم');
    expect(
      prioritySection.querySelector('[data-priority-slot="next"]')?.textContent,
    ).toContain(AR_STRINGS.tasks.list.undatedLabel);

    // 4. محاولة إضافة امتحان بلا تاريخ -> يجب رفضها برسالة role="alert" وعدم حفظها
    await addTaskViaForm({
      title: 'امتحان بدون تاريخ',
      type: 'exam',
      dueDate: '',
    });
    const form = container.querySelector('#task-title')!.closest('form')!;
    const alert = form.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain(
      AR_STRINGS.tasks.validation.dueDateRequired,
    );
    expect(await db.tasks.count()).toBe(3);

    // 5. محاكاة F5: إزالة المكوّن وإعادة تركيبه -> تبقى المهام بلا تاريخ بعد المؤرخة
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();

    const reloadedCards = getOrderedCards();
    expect(reloadedCards).toHaveLength(3);
    expect(reloadedCards[0].textContent).toContain('مراجعة مؤرخة الأسبوع القادم');
    expect(reloadedCards[1].textContent).toContain('تلخيص إضافي بلا موعد');
    expect(reloadedCards[1].textContent).toContain(
      AR_STRINGS.tasks.list.undatedLabel,
    );
    expect(reloadedCards[2].textContent).toContain('واجب مفتوح بلا موعد');

    const stored = await db.tasks.toArray();
    const storedUndated = stored.find((t) => t.title === 'تلخيص إضافي بلا موعد')!;
    expect(storedUndated.dueDate).toBeUndefined();
    expect(storedUndated.dueTime).toBeUndefined();
  });

  it('يعرض شارة النوع بأيقونة ونص والمدة المتبقية على البطاقتين، ويُظهر تنبيه الامتحان العاجل فوق رسالة عدم التقصير عند التبديل', async () => {
    await mountSection();

    // اليوم 2026-12-16 -> امتحان بعد 3 أيام (2026-12-19) وواجب بعد 7 أيام (2026-12-23)
    await addTaskViaForm({
      title: 'واجب الأسبوع القادم',
      type: 'homework',
      dueDate: '2026-12-23',
    });
    await addTaskViaForm({
      title: 'امتحان الفيزياء',
      type: 'exam',
      selectSubject: true,
      dueDate: '2026-12-19',
    });

    const prioritySection = container.querySelector(
      '[data-section="priority-focus"]',
    )!;
    const currentSlot = prioritySection.querySelector(
      '[data-priority-slot="current"]',
    )!;
    const nextSlot = prioritySection.querySelector(
      '[data-priority-slot="next"]',
    )!;

    // شارة النوع والمدة المتبقية بأيقونة ونص على البطاقة الحالية (امتحان)
    const currentTypeBadge = currentSlot.querySelector(
      '[data-priority-task-type="exam"]',
    )!;
    expect(currentTypeBadge).not.toBeNull();
    expect(currentTypeBadge.textContent).toContain('امتحان');
    expect(currentTypeBadge.querySelector('svg')).not.toBeNull();

    const currentRemaining = currentSlot.querySelector(
      '[data-priority-remaining-time="3"]',
    )!;
    expect(currentRemaining).not.toBeNull();
    expect(currentRemaining.textContent).toContain('باقي 3 أيام');
    expect(currentRemaining.querySelector('svg')).not.toBeNull();

    // شارة النوع والمدة المتبقية بأيقونة ونص على البطاقة التالية (واجب)
    const nextTypeBadge = nextSlot.querySelector(
      '[data-priority-task-type="homework"]',
    )!;
    expect(nextTypeBadge).not.toBeNull();
    expect(nextTypeBadge.textContent).toContain('واجب');
    expect(nextTypeBadge.querySelector('svg')).not.toBeNull();

    const nextRemaining = nextSlot.querySelector(
      '[data-priority-remaining-time="7"]',
    )!;
    expect(nextRemaining).not.toBeNull();
    expect(nextRemaining.textContent).toContain('باقي 7 أيام');
    expect(nextRemaining.querySelector('svg')).not.toBeNull();

    // لا يوجد تنبيه قبل التبديل
    expect(
      prioritySection.querySelector('[data-priority-swap-warning]'),
    ).toBeNull();

    // الضغط على «سأبدأ بالمهمة التالية»
    await act(async () => {
      findExactButton(
        AR_STRINGS.planning.swapToNextButton,
        prioritySection,
      )!.click();
    });
    await flushAsync(4);

    // لم يُمنع المستخدم من المتابعة، وتبقى البطاقة التالية موضِّحة أن الامتحان قريب
    const swappedCurrent = prioritySection.querySelector(
      '[data-priority-slot="current"]',
    )!;
    const swappedNext = prioritySection.querySelector(
      '[data-priority-slot="next"]',
    )!;
    expect(swappedCurrent.textContent).toContain('واجب الأسبوع القادم');
    expect(swappedCurrent.textContent).toContain(
      AR_STRINGS.planning.manualSwapBadge,
    );
    expect(
      swappedNext.querySelector('[data-priority-task-type="exam"]'),
    ).not.toBeNull();
    expect(swappedNext.textContent).toContain(
      AR_STRINGS.planning.urgentExamBadge,
    );

    // ظهور تنبيه فرق الأولوية بأيقونة فوق رسالة عدم التقصير
    const warning = prioritySection.querySelector(
      '[data-priority-swap-warning="urgent_exam"]',
    )!;
    const notice = prioritySection.querySelector('[role="status"]')!;
    expect(warning).not.toBeNull();
    expect(warning.getAttribute('role')).toBe('alert');
    expect(warning.querySelector('svg')).not.toBeNull();
    expect(warning.textContent).toBe(
      'تنبيه: امتحان الفيزياء باقي عليه 3 أيام وهو الأهم حاليًا. تقدر تكمل بهذه المهمة، لكن خلّي بالك من موعد الامتحان.',
    );
    expect(notice).not.toBeNull();
    expect(notice.textContent).toContain('دون تسجيل أي تقصير');
    expect(
      Boolean(
        warning.compareDocumentPosition(notice) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    // عند العودة للترتيب المقترح يختفي التنبيه
    await act(async () => {
      findExactButton(
        AR_STRINGS.planning.restoreSuggestedButton,
        prioritySection,
      )!.click();
    });
    await flushAsync(4);
    expect(
      prioritySection.querySelector('[data-priority-swap-warning]'),
    ).toBeNull();
  });

  it('يخفي تنبيه التبديل عند فرق نقاط صغير، ويعرض «متأخر يومين» و«بلا موعد» وتنبيه فرق النقاط الكبير', async () => {
    await mountSection();

    // 1. فرق نقاط صغير: مهمة اليوم (17) ومهمة الغد (11) -> فرق 6 < 15
    await addTaskViaForm({
      title: 'مهمة اليوم',
      type: 'task',
      dueDate: '2026-12-16',
    });
    await addTaskViaForm({
      title: 'مهمة الغد',
      type: 'task',
      dueDate: '2026-12-17',
    });

    const prioritySection = container.querySelector(
      '[data-section="priority-focus"]',
    )!;
    const taskBadge = prioritySection.querySelector(
      '[data-priority-slot="current"] [data-priority-task-type="task"]',
    )!;
    expect(taskBadge.textContent).toContain('مهمة');
    expect(taskBadge.querySelector('svg')).not.toBeNull();
    expect(
      prioritySection.querySelector(
        '[data-priority-slot="current"] [data-priority-remaining-time="0"]',
      )?.textContent,
    ).toContain('اليوم');
    expect(
      prioritySection.querySelector(
        '[data-priority-slot="next"] [data-priority-remaining-time="1"]',
      )?.textContent,
    ).toContain('باقي يوم واحد');

    await act(async () => {
      findExactButton(
        AR_STRINGS.planning.swapToNextButton,
        prioritySection,
      )!.click();
    });
    await flushAsync(4);
    expect(
      prioritySection.querySelector('[data-priority-swap-warning]'),
    ).toBeNull();
    expect(prioritySection.querySelector('[role="status"]')?.textContent).toContain(
      'دون تسجيل أي تقصير',
    );

    // 2. حالة «متأخر يومين» + «بلا موعد» مع فرق نقاط كبير (23 مقابل 6 -> 17 >= 15)
    await db.tasks.clear();
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();

    await addTaskViaForm({
      title: 'واجب متأخر',
      type: 'homework',
      dueDate: '2026-12-14',
    });
    await addTaskViaForm({
      title: 'مهمة مفتوحة بلا موعد',
      type: 'task',
      dueDate: '',
    });

    const reloadedSection = container.querySelector(
      '[data-section="priority-focus"]',
    )!;
    expect(
      reloadedSection.querySelector(
        '[data-priority-slot="current"] [data-priority-remaining-time="-2"]',
      )?.textContent,
    ).toContain('متأخر يومين');
    const undatedRemaining = reloadedSection.querySelector(
      '[data-priority-slot="next"] [data-priority-remaining-time="undated"]',
    )!;
    expect(undatedRemaining.textContent).toContain('بلا موعد');
    expect(undatedRemaining.querySelector('svg')).not.toBeNull();

    await act(async () => {
      findExactButton(
        AR_STRINGS.planning.swapToNextButton,
        reloadedSection,
      )!.click();
    });
    await flushAsync(4);
    const largeGapWarning = reloadedSection.querySelector(
      '[data-priority-swap-warning="large_score_gap"]',
    )!;
    expect(largeGapWarning).not.toBeNull();
    expect(largeGapWarning.textContent).toContain('واجب متأخر');
    expect(largeGapWarning.textContent).toContain('فات موعده بيومين');
    expect(largeGapWarning.textContent).toContain('17 نقطة');
  });

  it('يعرض وضع الموافقة السريعة لمهمة متأخرة واحدة، ويطبّق دون زيادة deferCount، ويتيح التراجع بالجلسة الحالية', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'واجب الفيزياء المتأخر',
      type: 'homework',
      selectSubject: true,
      dueDate: '2026-12-14',
      dueTime: '17:00',
      estimatedMinutes: '45',
    });

    const card = container.querySelector('[data-section="reschedule-proposal"]')!;
    expect(card).not.toBeNull();
    expect(card.getAttribute('data-reschedule-mode')).toBe('quick');
    expect(card.textContent).toContain('واجب الفيزياء المتأخر');
    expect(card.textContent).toContain('17:00');
    expect(card.querySelector('#reschedule-explanation-details')).toBeNull();

    // توسيع التفاصيل الكاملة يعرض البنود الخمسة
    await act(async () => {
      findExactButton(AR_STRINGS.reschedule.buttons.showDetails, card)!.click();
    });
    expect(card.querySelectorAll('[data-reschedule-explanation]')).toHaveLength(5);

    // الموافقة السريعة
    await act(async () => {
      findExactButton(AR_STRINGS.reschedule.buttons.approveQuick, card)!.click();
    });
    await flushAsync(8);

    const savedAfterApply = (await db.tasks.toArray()).find(
      (t) => t.title === 'واجب الفيزياء المتأخر',
    )!;
    expect(savedAfterApply.dueDate).toBe('2026-12-16');
    expect(savedAfterApply.dueTime).toBeUndefined();
    expect(savedAfterApply.deferCount).toBe(0);

    // اختفاء بطاقة الاقتراح وظهور شريط التراجع مع ملاحظة الجلسة فقط
    expect(container.querySelector('[data-section="reschedule-proposal"]')).toBeNull();
    const undoBanner = container.querySelector('[data-section="reschedule-undo"]')!;
    expect(undoBanner).not.toBeNull();
    expect(undoBanner.textContent).toContain('خلال هذه الجلسة فقط');

    // الضغط على التراجع يعيد التاريخ والساعة دون زيادة deferCount وتعود البطاقة للظهور
    await act(async () => {
      findExactButton(AR_STRINGS.reschedule.buttons.undo, undoBanner)!.click();
    });
    await flushAsync(8);

    const savedAfterUndo = (await db.tasks.toArray()).find(
      (t) => t.title === 'واجب الفيزياء المتأخر',
    )!;
    expect(savedAfterUndo.dueDate).toBe('2026-12-14');
    expect(savedAfterUndo.dueTime).toBe('17:00');
    expect(savedAfterUndo.deferCount).toBe(0);
    expect(container.querySelector('[data-section="reschedule-undo"]')).toBeNull();
    expect(
      container.querySelector('[data-section="reschedule-proposal"]'),
    ).not.toBeNull();
  });

  it('يعرض الوضع الكامل بالبنود الخمسة لـ 3 مهام من نفس المادة (2+1)، ولا ينقل الامتحان المتأخر ولا المهمة بلا موعد', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'فيزياء 1',
      type: 'task',
      selectSubject: true,
      dueDate: '2026-12-13',
      estimatedMinutes: '30',
    });
    vi.setSystemTime(new Date('2026-12-16T10:01:00Z'));
    await addTaskViaForm({
      title: 'فيزياء 2',
      type: 'task',
      selectSubject: true,
      dueDate: '2026-12-14',
      estimatedMinutes: '30',
    });
    vi.setSystemTime(new Date('2026-12-16T10:02:00Z'));
    await addTaskViaForm({
      title: 'فيزياء 3',
      type: 'task',
      selectSubject: true,
      dueDate: '2026-12-15',
      estimatedMinutes: '30',
    });
    vi.setSystemTime(new Date('2026-12-16T10:03:00Z'));
    await addTaskViaForm({
      title: 'امتحان الفيزياء المتأخر',
      type: 'exam',
      selectSubject: true,
      dueDate: '2026-12-12',
    });
    vi.setSystemTime(new Date('2026-12-16T10:04:00Z'));
    await addTaskViaForm({
      title: 'مهمة مفتوحة بلا موعد',
      type: 'task',
      dueDate: '',
    });

    const card = container.querySelector('[data-section="reschedule-proposal"]')!;
    expect(card).not.toBeNull();
    expect(card.getAttribute('data-reschedule-mode')).toBe('full');
    expect(card.querySelectorAll('[data-reschedule-explanation]')).toHaveLength(5);

    const moveItems = Array.from(card.querySelectorAll('[data-reschedule-move]'));
    expect(moveItems).toHaveLength(3);
    const toDates = moveItems.map((el) => el.getAttribute('data-reschedule-to'));
    expect(toDates.filter((d) => d === '2026-12-16')).toHaveLength(2);
    expect(toDates.filter((d) => d === '2026-12-17')).toHaveLength(1);

    // تنبيه الامتحان المتأخر ظاهر، والمهمة بلا موعد غير موجودة في البطاقة
    expect(card.querySelector('[data-reschedule-overdue-exams]')?.textContent).toContain(
      'امتحان الفيزياء المتأخر',
    );
    expect(card.textContent).not.toContain('مهمة مفتوحة بلا موعد');

    // الموافقة وتطبيق الخطة
    await act(async () => {
      findExactButton(AR_STRINGS.reschedule.buttons.approveFull, card)!.click();
    });
    await flushAsync(8);

    const allTasks = await db.tasks.toArray();
    const exam = allTasks.find((t) => t.title === 'امتحان الفيزياء المتأخر')!;
    const undated = allTasks.find((t) => t.title === 'مهمة مفتوحة بلا موعد')!;
    expect(exam.dueDate).toBe('2026-12-12');
    expect(undated.dueDate).toBeUndefined();
    const physTasks = allTasks.filter((t) => t.title.startsWith('فيزياء '));
    expect(physTasks.every((t) => (t.deferCount ?? 0) === 0)).toBe(true);
    expect(physTasks.filter((t) => t.dueDate === '2026-12-16')).toHaveLength(2);
    expect(physTasks.filter((t) => t.dueDate === '2026-12-17')).toHaveLength(1);
  });

  it('يحفظ الرفض/الإغلاق لليوم في appSettings ويبقى مخفيًا بعد F5، ويتيح إعادة الفتح، ويعود تلقائيًا في اليوم التالي', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مهمة متأخرة للإغلاق',
      type: 'task',
      dueDate: '2026-12-14',
    });

    const card = container.querySelector('[data-section="reschedule-proposal"]')!;
    expect(card).not.toBeNull();

    await act(async () => {
      findExactButton(AR_STRINGS.reschedule.buttons.reject, card)!.click();
    });
    await flushAsync(8);

    expect(container.querySelector('[data-section="reschedule-proposal"]')).toBeNull();
    const notice = container.querySelector('[data-reschedule-notice]')!;
    expect(notice.textContent).toContain('دون أي تقصير');
    const savedSetting = await db.appSettings.get(
      APP_SETTING_KEYS.rescheduleDismissedDate,
    );
    expect(savedSetting?.value).toBe('2026-12-16');

    const task = (await db.tasks.toArray())[0];
    expect(task.dueDate).toBe('2026-12-14');
    expect(task.deferCount).toBe(0);

    // محاكاة F5 في نفس اليوم -> تبقى البطاقة مخفية ويظهر زر إعادة الفتح الصغير
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();

    expect(container.querySelector('[data-section="reschedule-proposal"]')).toBeNull();
    const reopenBtn = container.querySelector<HTMLButtonElement>(
      '[data-action="reopen-reschedule"]',
    )!;
    expect(reopenBtn).not.toBeNull();

    // إعادة الفتح ثم الإغلاق لليوم مجددًا
    await act(async () => {
      reopenBtn.click();
    });
    await flushAsync(8);
    const reopenedCard = container.querySelector(
      '[data-section="reschedule-proposal"]',
    )!;
    expect(reopenedCard).not.toBeNull();

    await act(async () => {
      findExactButton(
        AR_STRINGS.reschedule.buttons.dismissForToday,
        reopenedCard,
      )!.click();
    });
    await flushAsync(8);
    expect(container.querySelector('[data-section="reschedule-proposal"]')).toBeNull();

    // الانتقال لليوم التالي + إعادة التحميل -> تظهر البطاقة تلقائيًا
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();

    expect(
      container.querySelector('[data-section="reschedule-proposal"]'),
    ).not.toBeNull();
  });

  it('لا يفشل بصمت عند خطأ التخزين أثناء تطبيق إعادة الجدولة ويعرض تنبيه role="alert"', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مهمة اختبار الخطأ',
      type: 'task',
      dueDate: '2026-12-14',
    });

    const card = container.querySelector('[data-section="reschedule-proposal"]')!;
    vi.spyOn(db.tasks, 'put').mockRejectedValueOnce(new Error('DB write failed'));

    await act(async () => {
      findExactButton(AR_STRINGS.reschedule.buttons.approveQuick, card)!.click();
    });
    await flushAsync(8);

    const errorAlert = container.querySelector('[data-reschedule-error="true"]');
    expect(errorAlert).not.toBeNull();
    expect(errorAlert?.getAttribute('role')).toBe('alert');
    expect(container.querySelector('[data-section="reschedule-undo"]')).toBeNull();
    const task = (await db.tasks.toArray())[0];
    expect(task.dueDate).toBe('2026-12-14');
  });

  it('يزامن حالة الدرس داخل نموذج المتابعة عند تغيّرها أثناء فتحه ويعطّل القائمة السريعة المنافسة في البطاقة', async () => {
    const nowIso = '2026-12-16T10:00:00.000Z';
    const sampleTask: TaskRecord = {
      id: 'tsk_sync',
      title: 'حل تدريبات تأثير دوبلر',
      type: 'homework',
      status: 'pending',
      subjectId,
      lessonId: 'les_doppler',
      dueDate: '2026-12-16',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const initialLesson: LessonRecord = {
      id: 'les_doppler',
      subjectId,
      title: 'تأثير دوبلر',
      status: AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const onSubmit = vi.fn().mockResolvedValue(undefined);
    await act(async () => {
      root.render(
        <TaskCompletionForm
          formId="sync-test-form"
          task={sampleTask}
          linkedLesson={initialLesson}
          errors={[]}
          submitting={false}
          onSubmit={onSubmit}
          onCancel={() => {}}
          onClearErrors={() => {}}
        />,
      );
    });

    // تغيّر حالة الدرس خارجيًا أثناء بقاء النموذج مفتوحًا
    const updatedLessonProp: LessonRecord = {
      ...initialLesson,
      status: AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    };
    await act(async () => {
      root.render(
        <TaskCompletionForm
          formId="sync-test-form"
          task={sampleTask}
          linkedLesson={updatedLessonProp}
          errors={[]}
          submitting={false}
          onSubmit={onSubmit}
          onCancel={() => {}}
          onClearErrors={() => {}}
        />,
      );
    });

    const form = container.querySelector<HTMLFormElement>('#sync-test-form')!;
    const statusSelect = form.querySelector<HTMLSelectElement>(
      '[data-field="lesson-status-after"]',
    )!;
    expect(statusSelect.value).toBe(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );

    await act(async () => {
      setNativeInputValue(
        form.querySelector<HTMLInputElement>('[data-field="actual-minutes"]')!,
        '35',
      );
    });
    await act(async () => {
      form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].lessonStatusAfter).toBe(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );

    // عند فتح النموذج على مهمة درسها محذوف مسبقًا -> إخفاء القائمة وإظهار تنبيه الحذف، وعند ربط درس جديد -> تهيئة حالته
    await act(async () => {
      root.render(
        <TaskCompletionForm
          formId="sync-test-form"
          task={sampleTask}
          linkedLesson={null}
          hasDeletedLesson
          errors={[]}
          submitting={false}
          onSubmit={onSubmit}
          onCancel={() => {}}
          onClearErrors={() => {}}
        />,
      );
    });
    expect(form.querySelector('[data-field="lesson-status-after"]')).toBeNull();
    expect(form.textContent).toContain(
      AR_STRINGS.tasks.followUp.deletedLinkedLessonNote,
    );

    await act(async () => {
      root.render(
        <TaskCompletionForm
          formId="sync-test-form"
          task={sampleTask}
          linkedLesson={initialLesson}
          errors={[]}
          submitting={false}
          onSubmit={onSubmit}
          onCancel={() => {}}
          onClearErrors={() => {}}
        />,
      );
    });
    expect(
      form.querySelector<HTMLSelectElement>('[data-field="lesson-status-after"]')
        ?.value,
    ).toBe(AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood);

    // داخل TasksSection: تعطيل القائمة السريعة في البطاقة أثناء فتح نموذج المتابعة لمنع التضارب
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await mountSection();
    await addTaskViaForm({
      title: 'حل تدريبات تأثير دوبلر',
      type: 'homework',
      selectSubject: true,
      selectLesson: true,
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    await act(async () => {
      findButtonByText(AR_STRINGS.tasks.list.completeAction, card)!.click();
    });
    await flushAsync(4);

    const quickSelect = card.querySelector<HTMLSelectElement>(
      `select[aria-label="${AR_STRINGS.tasks.list.lessonStatusAria('قانون أوم')}"]`,
    )!;
    expect(quickSelect.disabled).toBe(true);
  });

  it('يحدّث حالة الدرس المرتبط من «تمت المذاكرة والفهم» إلى «تم حل التدريبات» ويظهرها بالاسم في الإشعار وفي قسم المواد والدروس', async () => {
    await updateLessonStatus(
      lessonId,
      AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
      db,
    );
    await mountSection();

    await addTaskViaForm({
      title: 'حل تدريبات تأثير دوبلر',
      type: 'homework',
      selectSubject: true,
      selectLesson: true,
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    await act(async () => {
      findButtonByText(AR_STRINGS.tasks.list.completeAction, card)!.click();
    });
    await flushAsync(4);

    const inlineForm = card.querySelector('form')!;
    const statusSelect = inlineForm.querySelector<HTMLSelectElement>(
      '[data-field="lesson-status-after"]',
    )!;
    expect(statusSelect.value).toBe(
      AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
    );

    await act(async () => {
      setNativeInputValue(
        inlineForm.querySelector<HTMLInputElement>(
          '[data-field="actual-minutes"]',
        )!,
        '35',
      );
      setNativeInputValue(
        statusSelect,
        AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
      );
    });
    await act(async () => {
      inlineForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    expect((await db.lessons.get(lessonId))?.status).toBe(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );

    const updatedCard = container.querySelector('[data-task-id]')!;
    const quickSelect = updatedCard.querySelector<HTMLSelectElement>(
      `select[aria-label="${AR_STRINGS.tasks.list.lessonStatusAria('قانون أوم')}"]`,
    )!;
    expect(quickSelect.value).toBe(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );

    const listNotice = container.querySelector('[data-list-notice="true"]');
    expect(listNotice?.getAttribute('role')).toBe('status');
    expect(listNotice?.textContent).toContain(
      `تم حفظ المتابعة وتحديث حالة الدرس إلى: ${AR_STRINGS.curriculum.lessonStatuses.exercisesSolved}`,
    );
    expect(listNotice?.textContent).toContain('قانون أوم');

    // الانتقال إلى قسم المواد والدروس والتحقق من ظهور الحالة الجديدة فورًا
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await act(async () => {
      root.render(<CurriculumSection />);
    });
    await flushAsync(10);

    const curriculumSelect = container.querySelector<HTMLSelectElement>(
      `select[aria-label="${AR_STRINGS.curriculum.lessonStatusLabel}: قانون أوم"]`,
    )!;
    expect(curriculumSelect).not.toBeNull();
    expect(curriculumSelect.value).toBe(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );
  });

  it('يخفي قائمة حالة الدرس للمهمة غير المرتبطة ويعرض جملة واضحة داخل النموذج وفي رسالة النجاح', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مهمة عامة غير مرتبطة',
      type: 'task',
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    await act(async () => {
      findButtonByText(AR_STRINGS.tasks.list.completeAction, card)!.click();
    });
    await flushAsync(4);

    const inlineForm = card.querySelector('form')!;
    expect(
      inlineForm.querySelector('[data-field="lesson-status-after"]'),
    ).toBeNull();
    expect(inlineForm.textContent).toContain('هذه المهمة غير مرتبطة بدرس');

    await act(async () => {
      setNativeInputValue(
        inlineForm.querySelector<HTMLInputElement>(
          '[data-field="actual-minutes"]',
        )!,
        '35',
      );
    });
    await act(async () => {
      inlineForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    const listNotice = container.querySelector('[data-list-notice="true"]');
    expect(listNotice?.textContent).toContain('غير مرتبطة بدرس');
    expect((await db.lessons.get(lessonId))?.status).toBe(
      AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
    );
    const logs = await db.performanceLogs.toArray();
    expect(logs[0].lessonStatusAfter).toBeUndefined();
  });

  it('لا يدّعي تحديث حالة الدرس في رسالة النجاح أو سجل الأداء إذا حُذف الدرس قبل حفظ المتابعة', async () => {
    await mountSection();

    await addTaskViaForm({
      title: 'مهمة حُذف درسها',
      type: 'homework',
      selectSubject: true,
      selectLesson: true,
      dueDate: '2026-12-16',
    });

    const card = container.querySelector('[data-task-id]')!;
    await act(async () => {
      findButtonByText(AR_STRINGS.tasks.list.completeAction, card)!.click();
    });
    await flushAsync(4);

    const inlineForm = card.querySelector('form')!;
    await act(async () => {
      setNativeInputValue(
        inlineForm.querySelector<HTMLInputElement>(
          '[data-field="actual-minutes"]',
        )!,
        '35',
      );
      setNativeInputValue(
        inlineForm.querySelector<HTMLSelectElement>(
          '[data-field="lesson-status-after"]',
        )!,
        AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
      );
    });

    // حذف الدرس من القاعدة قبل الضغط على تأكيد الإتمام
    await db.lessons.delete(lessonId);

    await act(async () => {
      inlineForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    const logs = await db.performanceLogs.toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0].actualMinutes).toBe(35);
    expect(logs[0].lessonStatusAfter).toBeUndefined();

    const listNotice = container.querySelector('[data-list-notice="true"]');
    expect(listNotice?.textContent).toContain('محذوف');
    expect(listNotice?.textContent).not.toContain(
      AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
    );
  });
});
