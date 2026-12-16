// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSubject} from '@/src/db/curriculumStore';
import {db, initializeDatabase} from '@/src/db/database';
import {createRecurringClass} from '@/src/db/weeklyScheduleStore';
import {AR_STRINGS} from '@/src/i18n/ar';
import {WeeklyScheduleSection} from './WeeklyScheduleSection';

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

describe('اختبارات تكامل واجهة جدول الدروس الأسبوعي (إعادة إنتاج الأعطال والتحقق من الإصلاح)', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    // تثبيت Date فقط على الأربعاء 2026-12-16 مع إبقاء المؤقتات الحقيقية لعمل Dexie
    vi.useFakeTimers({
      now: new Date('2026-12-16T10:00:00Z'),
      toFake: ['Date'],
    });

    db.close();
    await db.delete();
    await initializeDatabase(db);

    const sub = await createSubject({name: 'الفيزياء'}, db);
    if (!sub.ok) throw new Error('تعذر إنشاء مادة الفيزياء للاختبار');

    const rec = await createRecurringClass(
      {
        subjectId: sub.data.id,
        lessonTitle: 'حصة الفيزياء الأساسية',
        daysOfWeek: [0, 2], // الأحد (2026-12-13) والثلاثاء (2026-12-15)
        time: '16:00',
      },
      db,
    );
    if (!rec.ok) throw new Error('تعذر إنشاء الحصة المتكررة للاختبار');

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
      root.render(<WeeklyScheduleSection />);
    });
    await flushAsync(10);
  }

  function findButtonByText(text: string, scope: ParentNode = container) {
    return Array.from(scope.querySelectorAll('button')).find((btn) =>
      btn.textContent?.trim().includes(text),
    );
  }

  it('العطل 1: يفتح نموذج "تعديل هذا الموعد فقط" مباشرةً داخل عنصر موعد الأحد ويحفظ التعديل برسالة واضحة', async () => {
    await mountSection();

    const editButtons = Array.from(container.querySelectorAll('button')).filter(
      (btn) =>
        btn.textContent?.trim() ===
        AR_STRINGS.weeklySchedule.editOccurrenceAction,
    );
    expect(editButtons.length).toBeGreaterThanOrEqual(2);

    // أول زر يخص الأحد 2026-12-13
    const sundayEditBtn = editButtons[0];
    const sundayListItem = sundayEditBtn.closest('li');
    expect(sundayListItem).not.toBeNull();

    await act(async () => {
      sundayEditBtn.click();
    });
    await flushAsync(4);

    // يجب أن يُوسم الزر بـ aria-expanded="true" ويظهر النموذج داخل نفس <li> مباشرة (لا في أعلى البطاقة بعيدًا)
    expect(sundayEditBtn.getAttribute('aria-expanded')).toBe('true');
    const inlineForm = sundayListItem?.querySelector('form');
    expect(inlineForm).not.toBeNull();

    const timeInput = inlineForm?.querySelector<HTMLInputElement>('#occ-time');
    const titleInput = inlineForm?.querySelector<HTMLInputElement>('#occ-title');
    expect(timeInput).not.toBeNull();
    expect(titleInput).not.toBeNull();

    await act(async () => {
      setNativeInputValue(timeInput!, '18:00');
      setNativeInputValue(titleInput!, 'فيزياء — موعد الأحد المعدل');
    });

    await act(async () => {
      inlineForm!.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    expect(container.textContent).toContain('فيزياء — موعد الأحد المعدل');
    expect(container.textContent).toContain('18:00');
    expect(container.textContent).toContain('2026-12-13');
  });

  it('العطل 2: يعرض الدرس الاستثنائي (2026-12-17) في خانة الخميس فورًا حتى لو كان المستخدم يعرض الأسبوع التالي، مع ذكر التاريخ في رسالة النجاح', async () => {
    await mountSection();

    // الانتقال أولًا للأسبوع التالي (2026-12-19 – 2026-12-25) كما يحدث عند التحقق من إلغاء حصة
    const nextWeekBtn = findButtonByText(
      AR_STRINGS.weeklySchedule.nextWeekButton,
    );
    expect(nextWeekBtn).toBeDefined();
    await act(async () => {
      nextWeekBtn!.click();
    });
    await flushAsync(4);
    expect(container.textContent).toContain('2026-12-19');

    // إضافة درس استثنائي بتاريخ 2026-12-17 (الخميس)
    const titleInput =
      container.querySelector<HTMLInputElement>('#oneoff-title');
    const dateInput = container.querySelector<HTMLInputElement>('#oneoff-date');
    const oneOffForm = titleInput?.closest('form');
    expect(titleInput && dateInput && oneOffForm).toBeTruthy();

    await act(async () => {
      setNativeInputValue(titleInput!, 'مراجعة الخميس الاستثنائية');
      setNativeInputValue(dateInput!, '2026-12-17');
    });

    await act(async () => {
      oneOffForm!.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    // يجب أن ينتقل العرض إلى أسبوع 2026-12-12 – 2026-12-18 وتظهر الحصة داخل خانة الخميس 2026-12-17
    const thursdaySlot = container.querySelector(
      '[data-schedule-date="2026-12-17"]',
    );
    expect(thursdaySlot).not.toBeNull();
    expect(thursdaySlot?.textContent).toContain('مراجعة الخميس الاستثنائية');
    // رسالة النجاح تذكر التاريخ المحفوظ صراحةً
    expect(oneOffForm?.textContent).toContain('2026-12-17');
  });

  it('العطل 3: لا يستخدم <input type="date"> الخام المعرّض للانقلاب في RTL ويستخدم حقل نصي YYYY-MM-DD بـ dir="ltr"', async () => {
    await mountSection();
    const rawDateInputs = container.querySelectorAll('input[type="date"]');
    expect(rawDateInputs).toHaveLength(0);

    const oneOffDate = container.querySelector<HTMLInputElement>('#oneoff-date');
    expect(oneOffDate?.type).toBe('text');
    expect(oneOffDate?.getAttribute('dir')).toBe('ltr');
    expect(oneOffDate?.getAttribute('placeholder')).toBe('YYYY-MM-DD');

    // يقبل الأرقام العربية الهندية ويحولها تلقائيًا إلى YYYY-MM-DD
    await act(async () => {
      setNativeInputValue(oneOffDate!, '٢٠٢٦-١٢-١٧');
    });
    expect(oneOffDate?.value).toBe('2026-12-17');

    // يرفض التاريخ غير الصالح ويعرض رسالة خطأ فورية
    await act(async () => {
      setNativeInputValue(oneOffDate!, '2026-02-30');
    });
    expect(oneOffDate?.getAttribute('aria-invalid')).toBe('true');
    expect(container.textContent).toContain(
      AR_STRINGS.dateInput.invalidFormatHint,
    );
  });

  it('السيناريو الكامل + منع الفشل الصامت: إلغاء الثلاثاء، إضافة استثنائي في نفس الأسبوع، وإظهار خطأ عند فشل الحفظ', async () => {
    await mountSection();

    // 1. إضافة درس استثنائي يوم الخميس 2026-12-17 ضمن الأسبوع الحالي
    const titleInput =
      container.querySelector<HTMLInputElement>('#oneoff-title')!;
    const dateInput =
      container.querySelector<HTMLInputElement>('#oneoff-date')!;
    const oneOffForm = titleInput.closest('form')!;
    await act(async () => {
      setNativeInputValue(titleInput, 'حصة مسائل الخميس');
      setNativeInputValue(dateInput, '2026-12-17');
    });
    await act(async () => {
      oneOffForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    expect(
      container.querySelector('[data-schedule-date="2026-12-17"]')?.textContent,
    ).toContain('حصة مسائل الخميس');

    // 2. إلغاء موعد الثلاثاء 2026-12-15
    const tuesdaySlot = container.querySelector(
      '[data-schedule-date="2026-12-15"]',
    );
    const cancelBtn = tuesdaySlot
      ? findButtonByText(
          AR_STRINGS.weeklySchedule.cancelOccurrenceAction,
          tuesdaySlot,
        )
      : undefined;
    expect(cancelBtn).toBeDefined();
    await act(async () => {
      cancelBtn!.click();
    });
    await flushAsync(10);
    expect(tuesdaySlot?.textContent).toContain(
      AR_STRINGS.weeklySchedule.cancelledMarker,
    );

    // 3. محاكاة فشل حذف الاستثناء (استعادة الثلاثاء) -> يجب ظهور تنبيه خطأ واضح role="alert" وليس فشلًا صامتًا
    vi.spyOn(db.classExceptions, 'delete').mockRejectedValueOnce(
      new Error('Simulated IndexedDB failure'),
    );
    const restoreBtn = tuesdaySlot
      ? findButtonByText(
          AR_STRINGS.weeklySchedule.restoreOccurrenceAction,
          tuesdaySlot,
        )
      : undefined;
    expect(restoreBtn).toBeDefined();
    await act(async () => {
      restoreBtn!.click();
    });
    await flushAsync(8);

    const alertEl = container.querySelector('[role="alert"]');
    expect(alertEl).not.toBeNull();
    expect(alertEl?.textContent?.trim().length).toBeGreaterThan(0);
  });

  it('إضافة حصة متكررة من النموذج والتحقق من عدم تأثر الأسبوع التالي بتعديل الأحد أو إلغاء الثلاثاء أو استثنائي الخميس', async () => {
    await mountSection();

    // 1. إضافة حصة متكررة جديدة يوم الاثنين عبر نموذج الواجهة
    const recTitle = container.querySelector<HTMLInputElement>('#rec-title')!;
    const recForm = recTitle.closest('form')!;
    const mondayBtn = Array.from(recForm.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === AR_STRINGS.weekdays.full.monday,
    );
    expect(mondayBtn).toBeDefined();

    await act(async () => {
      setNativeInputValue(recTitle, 'مختبر الفيزياء الأسبوعي');
      mondayBtn!.click();
    });
    await act(async () => {
      recForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    expect(
      container.querySelector('[data-schedule-date="2026-12-14"]')?.textContent,
    ).toContain('مختبر الفيزياء الأسبوعي');

    // 2. تعديل موعد الأحد 2026-12-13 فقط
    const sundaySlot = container.querySelector(
      '[data-schedule-date="2026-12-13"]',
    )!;
    const sundayEditBtn = findButtonByText(
      AR_STRINGS.weeklySchedule.editOccurrenceAction,
      sundaySlot,
    )!;
    await act(async () => {
      sundayEditBtn.click();
    });
    await flushAsync(4);
    const inlineForm = sundaySlot.querySelector('form')!;
    await act(async () => {
      setNativeInputValue(
        inlineForm.querySelector<HTMLInputElement>('#occ-title')!,
        'فيزياء الأحد — استثناء',
      );
    });
    await act(async () => {
      inlineForm.dispatchEvent(
        new Event('submit', {bubbles: true, cancelable: true}),
      );
    });
    await flushAsync(10);

    // 3. إلغاء موعد الثلاثاء 2026-12-15 فقط
    const tuesdaySlot = container.querySelector(
      '[data-schedule-date="2026-12-15"]',
    )!;
    await act(async () => {
      findButtonByText(
        AR_STRINGS.weeklySchedule.cancelOccurrenceAction,
        tuesdaySlot,
      )!.click();
    });
    await flushAsync(10);

    // 4. إضافة درس استثنائي يوم الخميس 2026-12-17
    const oneOffTitle =
      container.querySelector<HTMLInputElement>('#oneoff-title')!;
    const oneOffDate =
      container.querySelector<HTMLInputElement>('#oneoff-date')!;
    await act(async () => {
      setNativeInputValue(oneOffTitle, 'مراجعة خميس واحدة فقط');
      setNativeInputValue(oneOffDate, '2026-12-17');
    });
    await act(async () => {
      oneOffTitle
        .closest('form')!
        .dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    });
    await flushAsync(10);
    expect(
      container.querySelector('[data-schedule-date="2026-12-17"]')?.textContent,
    ).toContain('مراجعة خميس واحدة فقط');

    // 5. الانتقال للأسبوع التالي (2026-12-19 – 2026-12-25) والتأكد من بقاء القاعدة الأصلية سليمة
    await act(async () => {
      findButtonByText(AR_STRINGS.weeklySchedule.nextWeekButton)!.click();
    });
    await flushAsync(6);

    const nextSunday = container.querySelector(
      '[data-schedule-date="2026-12-20"]',
    );
    const nextMonday = container.querySelector(
      '[data-schedule-date="2026-12-21"]',
    );
    const nextTuesday = container.querySelector(
      '[data-schedule-date="2026-12-22"]',
    );
    const nextThursday = container.querySelector(
      '[data-schedule-date="2026-12-24"]',
    );

    expect(nextSunday?.textContent).toContain('حصة الفيزياء الأساسية');
    expect(nextSunday?.textContent).not.toContain('فيزياء الأحد — استثناء');
    expect(nextMonday?.textContent).toContain('مختبر الفيزياء الأسبوعي');
    expect(nextTuesday?.textContent).toContain('حصة الفيزياء الأساسية');
    expect(nextTuesday?.textContent).not.toContain(
      AR_STRINGS.weeklySchedule.cancelledMarker,
    );
    expect(nextThursday?.textContent).not.toContain('مراجعة خميس واحدة فقط');
  });
});
