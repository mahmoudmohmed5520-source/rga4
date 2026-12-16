import {
  addDays,
  cairoDateTimeToUtcDate,
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  getEgyptianDayOfWeek,
  getOrderedWeekDays,
  getWeekRange,
  isValidDateOnly,
  isValidTimeOnly,
  parseDateOnly,
  type DateOnlyString,
  type EgyptianWeekdayMeta,
  type StandardWeekdayIndex,
  type TimeOnlyString,
  type WeekRange,
} from '@/src/domain/cairoCalendar';
import type {SubjectRecord, ValidationResult} from '@/src/domain/curriculum';
import {AR_STRINGS} from '@/src/i18n/ar';

export interface RecurringClassRecord {
  id: string;
  subjectId: string;
  lessonTitle: string;
  teacherName?: string;
  daysOfWeek: StandardWeekdayIndex[];
  time?: TimeOnlyString;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassExceptionRecord {
  id: string;
  recurringClassId?: string;
  type: 'modified' | 'cancelled' | 'added';
  originalDate: DateOnlyString;
  overrideDate?: DateOnlyString;
  subjectId?: string;
  lessonTitle?: string;
  teacherName?: string;
  time?: TimeOnlyString;
  clearTime?: boolean;
  notes?: string;
  createdAt: string;
}

export interface RecurringClassInput {
  subjectId: string;
  lessonTitle: string;
  teacherName?: string;
  daysOfWeek: readonly StandardWeekdayIndex[];
  time?: string;
  notes?: string;
}

export interface NormalizedRecurringClassInput {
  subjectId: string;
  lessonTitle: string;
  teacherName?: string;
  daysOfWeek: StandardWeekdayIndex[];
  time?: TimeOnlyString;
  notes?: string;
}

export interface ClassExceptionInput {
  type: 'modified' | 'cancelled' | 'added';
  recurringClassId?: string;
  originalDate: string;
  overrideDate?: string;
  subjectId?: string;
  lessonTitle?: string;
  teacherName?: string;
  time?: string;
  clearTime?: boolean;
  notes?: string;
}

export interface NormalizedClassExceptionInput {
  type: 'modified' | 'cancelled' | 'added';
  recurringClassId?: string;
  originalDate: DateOnlyString;
  overrideDate?: DateOnlyString;
  subjectId?: string;
  lessonTitle?: string;
  teacherName?: string;
  time?: TimeOnlyString;
  clearTime?: boolean;
  notes?: string;
}

export type OccurrenceDstStatus = 'normal' | 'non_existent' | 'repeated';

export interface ScheduledClassOccurrence {
  occurrenceKey: string;
  source: 'recurring' | 'modified' | 'added';
  recurringClassId?: string;
  exceptionId?: string;
  originalDate: DateOnlyString;
  date: DateOnlyString;
  standardDay: StandardWeekdayIndex;
  subjectId: string;
  lessonTitle: string;
  teacherName?: string;
  time?: TimeOnlyString;
  notes?: string;
  dstStatus: OccurrenceDstStatus;
  utcStartIso?: string;
}

export interface CancelledClassOccurrence {
  exceptionId: string;
  recurringClassId: string;
  originalDate: DateOnlyString;
  subjectId: string;
  lessonTitle: string;
  teacherName?: string;
  time?: TimeOnlyString;
}

export interface WeeklyScheduleDay {
  date: DateOnlyString;
  dayMeta: EgyptianWeekdayMeta;
  occurrences: ScheduledClassOccurrence[];
  cancelledOccurrences: CancelledClassOccurrence[];
}

export interface WeeklyScheduleResult {
  weekRange: WeekRange;
  orderedWeekDays: readonly EgyptianWeekdayMeta[];
  days: WeeklyScheduleDay[];
}

export function getStandardWeekday(dateStr: DateOnlyString): StandardWeekdayIndex {
  const {year, month, day} = parseDateOnly(dateStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() as StandardWeekdayIndex;
}

function isValidStandardDay(day: number): day is StandardWeekdayIndex {
  return Number.isInteger(day) && day >= 0 && day <= 6;
}

export function validateRecurringClassInput(
  input: RecurringClassInput,
  existingSubjects: readonly SubjectRecord[],
): ValidationResult<NormalizedRecurringClassInput> {
  const errors: string[] = [];
  const subjectId = input.subjectId.trim();
  const lessonTitle = input.lessonTitle.trim();
  const teacherName = input.teacherName?.trim() || undefined;
  const timeRaw = input.time?.trim() || undefined;
  const notes = input.notes?.trim() || undefined;

  if (!subjectId) {
    errors.push(AR_STRINGS.weeklySchedule.validation.subjectRequired);
  } else if (!existingSubjects.some((subject) => subject.id === subjectId)) {
    errors.push(AR_STRINGS.weeklySchedule.validation.subjectNotFound);
  }

  if (!lessonTitle) {
    errors.push(AR_STRINGS.weeklySchedule.validation.lessonTitleRequired);
  }

  const uniqueDays = new Set<StandardWeekdayIndex>();
  let hasInvalidDay = false;
  for (const day of input.daysOfWeek) {
    if (!isValidStandardDay(day)) {
      hasInvalidDay = true;
    } else {
      uniqueDays.add(day);
    }
  }

  if (hasInvalidDay) {
    errors.push(AR_STRINGS.weeklySchedule.validation.invalidDayIndex);
  } else if (uniqueDays.size === 0) {
    errors.push(AR_STRINGS.weeklySchedule.validation.daysRequired);
  }

  let validatedTime: TimeOnlyString | undefined;
  if (timeRaw !== undefined) {
    if (!isValidTimeOnly(timeRaw)) {
      errors.push(AR_STRINGS.weeklySchedule.validation.invalidTimeFormat);
    } else {
      validatedTime = timeRaw;
    }
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }

  return {
    ok: true,
    value: {
      subjectId,
      lessonTitle,
      teacherName,
      daysOfWeek: Array.from(uniqueDays).sort((a, b) => a - b),
      time: validatedTime,
      notes,
    },
  };
}

export function validateClassExceptionInput(
  input: ClassExceptionInput,
  existingSubjects: readonly SubjectRecord[],
  existingRecurringClasses: readonly RecurringClassRecord[],
  timeZone: string = DEFAULT_TIME_ZONE,
): ValidationResult<NormalizedClassExceptionInput> {
  const errors: string[] = [];
  const originalDateRaw = input.originalDate.trim();
  const overrideDateRaw = input.overrideDate?.trim() || undefined;
  const timeRaw = input.time?.trim() || undefined;
  const notes = input.notes?.trim() || undefined;
  const teacherName = input.teacherName?.trim() || undefined;

  let validOriginalDate: DateOnlyString | undefined;
  if (!isValidDateOnly(originalDateRaw)) {
    errors.push(AR_STRINGS.weeklySchedule.validation.invalidDateFormat);
  } else {
    validOriginalDate = originalDateRaw;
  }

  let validOverrideDate: DateOnlyString | undefined;
  if (overrideDateRaw !== undefined) {
    if (!isValidDateOnly(overrideDateRaw)) {
      errors.push(AR_STRINGS.weeklySchedule.validation.invalidDateFormat);
    } else {
      validOverrideDate = overrideDateRaw;
    }
  }

  let validatedTime: TimeOnlyString | undefined;
  if (timeRaw !== undefined) {
    if (!isValidTimeOnly(timeRaw)) {
      errors.push(AR_STRINGS.weeklySchedule.validation.invalidTimeFormat);
    } else {
      validatedTime = timeRaw;
    }
  }

  if (input.type === 'cancelled' || input.type === 'modified') {
    const recurring = existingRecurringClasses.find(
      (item) => item.id === input.recurringClassId,
    );
    if (!recurring) {
      errors.push(AR_STRINGS.weeklySchedule.validation.recurringNotFound);
    } else if (validOriginalDate) {
      const originalWeekday = getStandardWeekday(validOriginalDate);
      if (!recurring.daysOfWeek.includes(originalWeekday)) {
        errors.push(AR_STRINGS.weeklySchedule.validation.exceptionDateMismatch);
      }
    }

    const effectiveDate = validOverrideDate ?? validOriginalDate;
    const effectiveTime = input.clearTime
      ? undefined
      : timeRaw !== undefined
        ? validatedTime
        : recurring?.time;
    if (input.type === 'modified' && effectiveDate && effectiveTime) {
      const dstCheck = cairoDateTimeToUtcDate(
        effectiveDate,
        effectiveTime,
        timeZone,
      );
      if (!dstCheck.ok && dstCheck.reason === 'non_existent_time') {
        errors.push(AR_STRINGS.weeklySchedule.validation.nonExistentDstTime);
      }
    }

    if (errors.length > 0 || !validOriginalDate) {
      return {ok: false, errors};
    }

    const lessonTitle = input.lessonTitle?.trim() || undefined;
    return {
      ok: true,
      value: {
        type: input.type,
        recurringClassId: input.recurringClassId,
        originalDate: validOriginalDate,
        overrideDate:
          input.type === 'modified' ? validOverrideDate : undefined,
        lessonTitle: input.type === 'modified' ? lessonTitle : undefined,
        teacherName: input.type === 'modified' ? teacherName : undefined,
        time:
          input.type === 'modified' && !input.clearTime
            ? validatedTime
            : undefined,
        clearTime: input.type === 'modified' ? Boolean(input.clearTime) : undefined,
        notes: input.type === 'modified' ? notes : undefined,
      },
    };
  }

  // حالة 'added': درس استثنائي ليوم محدد دون تكرار
  const subjectId = input.subjectId?.trim() || '';
  const lessonTitle = input.lessonTitle?.trim() || '';

  if (!subjectId) {
    errors.push(AR_STRINGS.weeklySchedule.validation.subjectRequired);
  } else if (!existingSubjects.some((subject) => subject.id === subjectId)) {
    errors.push(AR_STRINGS.weeklySchedule.validation.subjectNotFound);
  }

  if (!lessonTitle) {
    errors.push(AR_STRINGS.weeklySchedule.validation.lessonTitleRequired);
  }

  if (validOriginalDate && validatedTime) {
    const dstCheck = cairoDateTimeToUtcDate(
      validOriginalDate,
      validatedTime,
      timeZone,
    );
    if (!dstCheck.ok && dstCheck.reason === 'non_existent_time') {
      errors.push(AR_STRINGS.weeklySchedule.validation.nonExistentDstTime);
    }
  }

  if (errors.length > 0 || !validOriginalDate) {
    return {ok: false, errors};
  }

  return {
    ok: true,
    value: {
      type: 'added',
      originalDate: validOriginalDate,
      subjectId,
      lessonTitle,
      teacherName,
      time: validatedTime,
      notes,
    },
  };
}

function compareOccurrences(
  a: ScheduledClassOccurrence,
  b: ScheduledClassOccurrence,
): number {
  if (a.time && b.time) {
    const timeDiff = a.time.localeCompare(b.time);
    if (timeDiff !== 0) return timeDiff;
  } else if (a.time && !b.time) {
    return -1;
  } else if (!a.time && b.time) {
    return 1;
  }
  return a.lessonTitle.localeCompare(b.lessonTitle, 'ar');
}

function resolveOccurrenceDstMeta(
  date: DateOnlyString,
  time: TimeOnlyString | undefined,
  timeZone: string,
): {dstStatus: OccurrenceDstStatus; utcStartIso?: string} {
  if (!time) {
    return {dstStatus: 'normal'};
  }
  const resolved = cairoDateTimeToUtcDate(date, time, timeZone);
  if (!resolved.ok) {
    return resolved.reason === 'non_existent_time'
      ? {dstStatus: 'non_existent'}
      : {dstStatus: 'normal'};
  }
  return {
    dstStatus: resolved.isRepeated ? 'repeated' : 'normal',
    utcStartIso: resolved.date.toISOString(),
  };
}

export interface GenerateWeekScheduleParams {
  anchorDate: DateOnlyString;
  recurringClasses: readonly RecurringClassRecord[];
  exceptions: readonly ClassExceptionRecord[];
  weekStartDay?: StandardWeekdayIndex;
  timeZone?: string;
}

/**
 * يبني جدول الأسبوع المحدد (7 أيام بدءًا من weekStartDay المقروء من الإعدادات)
 * بتطبيق قواعد التكرار الأسبوعي ثم الاستثناءات الفردية (تعديل / إلغاء / إضافة ليوم محدد)
 * دون تعديل قاعدة التكرار للأسابيع الأخرى.
 * يفحص حالة التوقيت الصيفي وفق timeZone:
 * - الوقت غير الموجود محليًا (فجوة بدء التوقيت الصيفي) يُوسَم بـ dstStatus: 'non_existent' دون تغييره بصمت.
 * - الوقت المتكرر محليًا (انتهاء التوقيت الصيفي) يُعرض مرة واحدة بالحدوث الأول مع dstStatus: 'repeated'.
 */
export function generateWeekSchedule({
  anchorDate,
  recurringClasses,
  exceptions,
  weekStartDay = DEFAULT_WEEK_START_DAY,
  timeZone = DEFAULT_TIME_ZONE,
}: GenerateWeekScheduleParams): WeeklyScheduleResult {
  const weekRange = getWeekRange(anchorDate, weekStartDay);
  const orderedWeekDays = getOrderedWeekDays(weekStartDay);
  const weekDaySet = new Set<DateOnlyString>(weekRange.days);

  const recurringById = new Map<string, RecurringClassRecord>();
  for (const item of recurringClasses) {
    recurringById.set(item.id, item);
  }

  // فهرسة استثناءات المواعيد المتكررة بالمفتاح (recurringClassId::originalDate)
  const recurringExceptionMap = new Map<string, ClassExceptionRecord>();
  for (const ex of exceptions) {
    if (
      (ex.type === 'cancelled' || ex.type === 'modified') &&
      ex.recurringClassId
    ) {
      recurringExceptionMap.set(`${ex.recurringClassId}::${ex.originalDate}`, ex);
    }
  }

  const occurrencesByDate = new Map<DateOnlyString, ScheduledClassOccurrence[]>();
  const cancelledByDate = new Map<DateOnlyString, CancelledClassOccurrence[]>();
  for (const date of weekRange.days) {
    occurrencesByDate.set(date, []);
    cancelledByDate.set(date, []);
  }

  const handledModifiedExceptionIds = new Set<string>();

  // 1. توليد الحصص المتكررة في أيام هذا الأسبوع وتطبيق استثناءات (إلغاء/تعديل)
  for (const date of weekRange.days) {
    const standardDay = getStandardWeekday(date);
    for (const recurring of recurringClasses) {
      if (!recurring.daysOfWeek.includes(standardDay)) {
        continue;
      }

      const exception = recurringExceptionMap.get(`${recurring.id}::${date}`);
      if (exception?.type === 'cancelled') {
        cancelledByDate.get(date)?.push({
          exceptionId: exception.id,
          recurringClassId: recurring.id,
          originalDate: date,
          subjectId: recurring.subjectId,
          lessonTitle: recurring.lessonTitle,
          teacherName: recurring.teacherName,
          time: recurring.time,
        });
        continue;
      }

      if (exception?.type === 'modified') {
        handledModifiedExceptionIds.add(exception.id);
        const effectiveDate = exception.overrideDate || date;
        if (!weekDaySet.has(effectiveDate)) {
          // نُقل الموعد إلى أسبوع آخر، فلا يظهر في هذا الأسبوع
          continue;
        }
        const effectiveTime = exception.clearTime
          ? undefined
          : exception.time ?? recurring.time;
        occurrencesByDate.get(effectiveDate)?.push({
          occurrenceKey: `mod_${exception.id}`,
          source: 'modified',
          recurringClassId: recurring.id,
          exceptionId: exception.id,
          originalDate: date,
          date: effectiveDate,
          standardDay: getStandardWeekday(effectiveDate),
          subjectId: recurring.subjectId,
          lessonTitle: exception.lessonTitle ?? recurring.lessonTitle,
          teacherName: exception.teacherName ?? recurring.teacherName,
          time: effectiveTime,
          notes: exception.notes ?? recurring.notes,
          ...resolveOccurrenceDstMeta(effectiveDate, effectiveTime, timeZone),
        });
        continue;
      }

      occurrencesByDate.get(date)?.push({
        occurrenceKey: `rec_${recurring.id}_${date}`,
        source: 'recurring',
        recurringClassId: recurring.id,
        originalDate: date,
        date,
        standardDay,
        subjectId: recurring.subjectId,
        lessonTitle: recurring.lessonTitle,
        teacherName: recurring.teacherName,
        time: recurring.time,
        notes: recurring.notes,
        ...resolveOccurrenceDstMeta(date, recurring.time, timeZone),
      });
    }
  }

  // 2. التقاط أي موعد معدَّل نُقل من أسبوع آخر ليقع داخل أيام هذا الأسبوع
  for (const ex of exceptions) {
    if (
      ex.type === 'modified' &&
      !handledModifiedExceptionIds.has(ex.id) &&
      ex.recurringClassId &&
      ex.overrideDate &&
      weekDaySet.has(ex.overrideDate)
    ) {
      const recurring = recurringById.get(ex.recurringClassId);
      if (!recurring) continue;
      const effectiveTime = ex.clearTime ? undefined : ex.time ?? recurring.time;
      occurrencesByDate.get(ex.overrideDate)?.push({
        occurrenceKey: `mod_${ex.id}`,
        source: 'modified',
        recurringClassId: recurring.id,
        exceptionId: ex.id,
        originalDate: ex.originalDate,
        date: ex.overrideDate,
        standardDay: getStandardWeekday(ex.overrideDate),
        subjectId: recurring.subjectId,
        lessonTitle: ex.lessonTitle ?? recurring.lessonTitle,
        teacherName: ex.teacherName ?? recurring.teacherName,
        time: effectiveTime,
        notes: ex.notes ?? recurring.notes,
        ...resolveOccurrenceDstMeta(ex.overrideDate, effectiveTime, timeZone),
      });
    }
  }

  // 3. إضافة الدروس الاستثنائية ليوم محدد ('added')
  for (const ex of exceptions) {
    if (ex.type !== 'added' || !ex.subjectId || !ex.lessonTitle) {
      continue;
    }
    const effectiveDate = ex.overrideDate || ex.originalDate;
    if (!weekDaySet.has(effectiveDate)) {
      continue;
    }
    occurrencesByDate.get(effectiveDate)?.push({
      occurrenceKey: `add_${ex.id}`,
      source: 'added',
      exceptionId: ex.id,
      originalDate: ex.originalDate,
      date: effectiveDate,
      standardDay: getStandardWeekday(effectiveDate),
      subjectId: ex.subjectId,
      lessonTitle: ex.lessonTitle,
      teacherName: ex.teacherName,
      time: ex.time,
      notes: ex.notes,
      ...resolveOccurrenceDstMeta(effectiveDate, ex.time, timeZone),
    });
  }

  const days: WeeklyScheduleDay[] = weekRange.days.map((date) => {
    const relativeIndex = getEgyptianDayOfWeek(date, weekStartDay);
    const dayMeta = orderedWeekDays[relativeIndex];
    const dayOccurrences = (occurrencesByDate.get(date) ?? []).sort(
      compareOccurrences,
    );
    const cancelledOccurrences = cancelledByDate.get(date) ?? [];
    return {
      date,
      dayMeta,
      occurrences: dayOccurrences,
      cancelledOccurrences,
    };
  });

  return {
    weekRange,
    orderedWeekDays,
    days,
  };
}

export function shiftScheduleWeekAnchor(
  anchorDate: DateOnlyString,
  deltaWeeks: number,
): DateOnlyString {
  return addDays(anchorDate, deltaWeeks * 7);
}

/**
 * يحدد التاريخ المرجعي (anchorDate) للعرض الأسبوعي بعد إضافة أو نقل موعد إلى targetDate:
 * - إذا كان targetDate يقع بالفعل ضمن الأسبوع المعروض حاليًا، يبقى نفس anchorDate.
 * - إذا كان في أسبوع آخر، يُعيد targetDate مع weekChanged: true لينتقل العرض فورًا لأسبوع الموعد.
 */
export function resolveWeekAnchorForDate(
  currentAnchor: DateOnlyString,
  targetDate: DateOnlyString,
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): {anchorDate: DateOnlyString; weekChanged: boolean} {
  const currentWeek = getWeekRange(currentAnchor, weekStartDay);
  if (currentWeek.days.includes(targetDate)) {
    return {anchorDate: currentAnchor, weekChanged: false};
  }
  return {anchorDate: targetDate, weekChanged: true};
}
