import {describe, expect, it} from 'vitest';
import {
  addDays,
  cairoDateTimeToUtcDate,
  diffDays,
  EGYPTIAN_WEEK_DAYS,
  formatArabicWeekRange,
  formatDateOnly,
  getCairoDateTimeParts,
  getCairoOffsetMinutes,
  getCairoTodayDateOnly,
  getEgyptianDayName,
  getEgyptianDayOfWeek,
  getMonthInfo,
  getWeekRange,
  isValidDateOnly,
  isValidTimeOnly,
  shiftMonth,
  shiftWeek,
} from './cairoCalendar';

describe('التحقق من صيغ التواريخ والأوقات (YYYY-MM-DD / HH:mm)', () => {
  it('يقبل التواريخ الصحيحة ويرفض التواريخ المستحيلة', () => {
    expect(isValidDateOnly('2026-12-15')).toBe(true);
    expect(isValidDateOnly('2024-02-29')).toBe(true); // سنة كبيسة
    expect(isValidDateOnly('2026-02-29')).toBe(false); // سنة غير كبيسة
    expect(isValidDateOnly('2026-04-31')).toBe(false);
    expect(isValidDateOnly('2026-13-01')).toBe(false);
    expect(isValidDateOnly('15-12-2026')).toBe(false);
  });

  it('يتحقق من صيغة الوقت الاختياري HH:mm بدقة', () => {
    expect(isValidTimeOnly('00:00')).toBe(true);
    expect(isValidTimeOnly('23:59')).toBe(true);
    expect(isValidTimeOnly('24:00')).toBe(false);
    expect(isValidTimeOnly('9:30')).toBe(false);
  });
});

describe('التقويم المصري (بداية الأسبوع السبت ونهايته الجمعة)', () => {
  it('يرتب أيام الأسبوع من السبت (0) إلى الجمعة (6)', () => {
    expect(EGYPTIAN_WEEK_DAYS[0].name).toBe('السبت');
    expect(EGYPTIAN_WEEK_DAYS[6].name).toBe('الجمعة');
  });

  it('يحسب نطاق الأسبوع المصري الصحيح لأي يوم داخل الأسبوع', () => {
    // الثلاثاء 2026-12-15 يقع في الأسبوع السبت 2026-12-12 إلى الجمعة 2026-12-18
    expect(getEgyptianDayOfWeek('2026-12-12')).toBe(0);
    expect(getEgyptianDayName('2026-12-12')).toBe('السبت');
    expect(getEgyptianDayOfWeek('2026-12-15')).toBe(3);
    expect(getEgyptianDayName('2026-12-15')).toBe('الثلاثاء');
    expect(getEgyptianDayOfWeek('2026-12-18')).toBe(6);
    expect(getEgyptianDayName('2026-12-18')).toBe('الجمعة');

    const week = getWeekRange('2026-12-15');
    expect(week.start).toBe('2026-12-12');
    expect(week.end).toBe('2026-12-18');
    expect(week.days).toHaveLength(7);
    expect(week.days[0]).toBe('2026-12-12');
    expect(week.days[6]).toBe('2026-12-18');
  });

  it('يتعامل مع الانتقال بين الأسابيع والشهور والسنوات بدقة', () => {
    // أسبوع يعبر نهاية السنة 2026 وبداية 2027 (السبت 2026-12-26 إلى الجمعة 2027-01-01)
    const crossYearWeek = getWeekRange('2026-12-31');
    expect(crossYearWeek.start).toBe('2026-12-26');
    expect(crossYearWeek.end).toBe('2027-01-01');

    const nextWeek = shiftWeek('2026-12-31', 1);
    expect(nextWeek.start).toBe('2027-01-02');
    expect(nextWeek.end).toBe('2027-01-08');

    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(diffDays('2026-12-26', '2027-01-01')).toBe(6);

    expect(shiftMonth(2026, 12, 1)).toEqual({year: 2027, month: 1});
    expect(shiftMonth(2027, 1, -1)).toEqual({year: 2026, month: 12});
  });

  it('يبني شبكة الشهر بحيث تبدأ كل صفوفها بيوم السبت وتنتهي بيوم الجمعة', () => {
    const dec2026 = getMonthInfo(2026, 12);
    expect(dec2026.start).toBe('2026-12-01');
    expect(dec2026.end).toBe('2026-12-31');
    expect(dec2026.daysInMonth).toBe(31);
    expect(dec2026.gridDays.length % 7).toBe(0);
    expect(getEgyptianDayOfWeek(dec2026.gridDays[0])).toBe(0); // السبت
    expect(
      getEgyptianDayOfWeek(dec2026.gridDays[dec2026.gridDays.length - 1]),
    ).toBe(6); // الجمعة
  });

  it('ينسّق نطاق الأسبوع العابر للسنوات بذكر السنتين', () => {
    const label = formatArabicWeekRange('2026-12-26', '2027-01-01');
    expect(label).toContain('2026');
    expect(label).toContain('2027');
  });
});

describe('منطقة القاهرة الزمنية (Africa/Cairo) والتوقيت الصيفي والشتوي', () => {
  it('يُخرج تاريخ اليوم بتوقيت القاهرة دون الاعتماد على توقيت الخادم/المتصفح', () => {
    // 2026-12-15 الساعة 22:30 UTC توافق 2026-12-16 الساعة 00:30 في القاهرة (UTC+2)
    const utcLateNight = new Date('2026-12-15T22:30:00Z');
    expect(getCairoTodayDateOnly(utcLateNight)).toBe('2026-12-16');

    const parts = getCairoDateTimeParts(utcLateNight);
    expect(parts.date).toBe('2026-12-16');
    expect(parts.time).toBe('00:30');
  });

  it('يكتشف فرق التوقيت الصيفي (+3) والشتوي (+2) تلقائيًا عبر Africa/Cairo', () => {
    const winterInstant = new Date('2026-01-15T12:00:00Z');
    const summerInstant = new Date('2026-07-15T12:00:00Z');

    expect(getCairoOffsetMinutes(winterInstant)).toBe(120); // UTC+2
    expect(getCairoOffsetMinutes(summerInstant)).toBe(180); // UTC+3
  });

  it('يحوّل التوقيت المحلي في القاهرة إلى UTC بدقة في الشتاء والصيف', () => {
    const winterResult = cairoDateTimeToUtcDate('2026-01-15', '14:30');
    expect(winterResult.ok).toBe(true);
    if (winterResult.ok) {
      expect(winterResult.date.toISOString()).toBe('2026-01-15T12:30:00.000Z');
      expect(winterResult.isRepeated).toBe(false);
    }

    const summerResult = cairoDateTimeToUtcDate('2026-07-15', '14:30');
    expect(summerResult.ok).toBe(true);
    if (summerResult.ok) {
      expect(summerResult.date.toISOString()).toBe('2026-07-15T11:30:00.000Z');
      expect(summerResult.isRepeated).toBe(false);
    }
  });

  it('يرفض الوقت غير الموجود عند بدء التوقيت الصيفي 2026 ويحول الأوقات العادية قبل وبعد الانتقال بدقة', () => {
    // التحقق عبر Africa/Cairo في 2026: تقفز الساعة من 2026-04-23 23:59 (UTC+2) إلى 2026-04-24 01:00 (UTC+3)
    const beforeSpringDst = cairoDateTimeToUtcDate('2026-04-23', '23:59');
    expect(beforeSpringDst.ok).toBe(true);
    if (beforeSpringDst.ok) {
      expect(beforeSpringDst.date.toISOString()).toBe('2026-04-23T21:59:00.000Z');
      expect(beforeSpringDst.isRepeated).toBe(false);
    }

    const nonExistentTime = cairoDateTimeToUtcDate(
      formatDateOnly(2026, 4, 24),
      '00:30',
    );
    expect(nonExistentTime).toEqual({
      ok: false,
      reason: 'non_existent_time',
    });

    const afterSpringDst = cairoDateTimeToUtcDate(
      formatDateOnly(2026, 4, 24),
      '01:00',
    );
    expect(afterSpringDst.ok).toBe(true);
    if (afterSpringDst.ok) {
      expect(afterSpringDst.date.toISOString()).toBe('2026-04-23T22:00:00.000Z');
      expect(afterSpringDst.isRepeated).toBe(false);
      const roundTrip = getCairoDateTimeParts(afterSpringDst.date);
      expect(roundTrip.date).toBe('2026-04-24');
      expect(roundTrip.time).toBe('01:00');
    }
  });

  it('يختار الظهور الأول للوقت المتكرر عند انتهاء التوقيت الصيفي 2026 ويحول الأوقات العادية قبل وبعد الانتقال بدقة', () => {
    // التحقق عبر Africa/Cairo في 2026: يوم 2026-10-29 تتكرر الساعة 23:00–23:59 مرتين (UTC+3 ثم UTC+2)
    const beforeFallBack = cairoDateTimeToUtcDate('2026-10-29', '22:59');
    expect(beforeFallBack.ok).toBe(true);
    if (beforeFallBack.ok) {
      expect(beforeFallBack.date.toISOString()).toBe('2026-10-29T19:59:00.000Z');
      expect(beforeFallBack.isRepeated).toBe(false);
    }

    const repeatedFallBack = cairoDateTimeToUtcDate('2026-10-29', '23:30');
    expect(repeatedFallBack.ok).toBe(true);
    if (repeatedFallBack.ok) {
      // الظهور الأول يكون على توقيت الصيف (UTC+3): 20:30 UTC
      expect(repeatedFallBack.date.toISOString()).toBe('2026-10-29T20:30:00.000Z');
      expect(repeatedFallBack.isRepeated).toBe(true);
    }

    const afterFallBack = cairoDateTimeToUtcDate('2026-10-30', '00:00');
    expect(afterFallBack.ok).toBe(true);
    if (afterFallBack.ok) {
      expect(afterFallBack.date.toISOString()).toBe('2026-10-29T22:00:00.000Z');
      expect(afterFallBack.isRepeated).toBe(false);
    }
  });
});
