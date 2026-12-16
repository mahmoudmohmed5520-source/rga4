import {AR_STRINGS} from '@/src/i18n/ar';

export const DEFAULT_TIME_ZONE = 'Africa/Cairo';
export const CAIRO_TIME_ZONE = DEFAULT_TIME_ZONE;

export type DateOnlyString = `${number}-${string}-${string}`;
export type TimeOnlyString = `${string}:${string}`;

/**
 * فهرس أيام الأسبوع القياسي (مطابق لـ Date.getUTCDay):
 * 0 = الأحد، 1 = الاثنين، 2 = الثلاثاء، 3 = الأربعاء، 4 = الخميس، 5 = الجمعة، 6 = السبت
 */
export type StandardWeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * بداية الأسبوع الافتراضية: السبت (6 وفق الترقيم القياسي).
 */
export const DEFAULT_WEEK_START_DAY: StandardWeekdayIndex = 6;

/**
 * فهرس أيام الأسبوع المصري نسبيًا لبداية الأسبوع:
 * 0 = اليوم الأول في الأسبوع (السبت افتراضيًا)، ...، 6 = آخر يوم في الأسبوع (الجمعة افتراضيًا)
 */
export type EgyptianWeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface EgyptianWeekdayMeta {
  index: EgyptianWeekdayIndex;
  standardDay: StandardWeekdayIndex;
  name: string;
  shortName: string;
}

export const STANDARD_WEEK_DAYS: readonly {
  standardDay: StandardWeekdayIndex;
  name: string;
  shortName: string;
}[] = [
  {
    standardDay: 0,
    name: AR_STRINGS.weekdays.full.sunday,
    shortName: AR_STRINGS.weekdays.short.sunday,
  },
  {
    standardDay: 1,
    name: AR_STRINGS.weekdays.full.monday,
    shortName: AR_STRINGS.weekdays.short.monday,
  },
  {
    standardDay: 2,
    name: AR_STRINGS.weekdays.full.tuesday,
    shortName: AR_STRINGS.weekdays.short.tuesday,
  },
  {
    standardDay: 3,
    name: AR_STRINGS.weekdays.full.wednesday,
    shortName: AR_STRINGS.weekdays.short.wednesday,
  },
  {
    standardDay: 4,
    name: AR_STRINGS.weekdays.full.thursday,
    shortName: AR_STRINGS.weekdays.short.thursday,
  },
  {
    standardDay: 5,
    name: AR_STRINGS.weekdays.full.friday,
    shortName: AR_STRINGS.weekdays.short.friday,
  },
  {
    standardDay: 6,
    name: AR_STRINGS.weekdays.full.saturday,
    shortName: AR_STRINGS.weekdays.short.saturday,
  },
] as const;

export const EGYPTIAN_WEEK_DAYS: readonly EgyptianWeekdayMeta[] = [
  {
    index: 0,
    standardDay: 6,
    name: AR_STRINGS.weekdays.full.saturday,
    shortName: AR_STRINGS.weekdays.short.saturday,
  },
  {
    index: 1,
    standardDay: 0,
    name: AR_STRINGS.weekdays.full.sunday,
    shortName: AR_STRINGS.weekdays.short.sunday,
  },
  {
    index: 2,
    standardDay: 1,
    name: AR_STRINGS.weekdays.full.monday,
    shortName: AR_STRINGS.weekdays.short.monday,
  },
  {
    index: 3,
    standardDay: 2,
    name: AR_STRINGS.weekdays.full.tuesday,
    shortName: AR_STRINGS.weekdays.short.tuesday,
  },
  {
    index: 4,
    standardDay: 3,
    name: AR_STRINGS.weekdays.full.wednesday,
    shortName: AR_STRINGS.weekdays.short.wednesday,
  },
  {
    index: 5,
    standardDay: 4,
    name: AR_STRINGS.weekdays.full.thursday,
    shortName: AR_STRINGS.weekdays.short.thursday,
  },
  {
    index: 6,
    standardDay: 5,
    name: AR_STRINGS.weekdays.full.friday,
    shortName: AR_STRINGS.weekdays.short.friday,
  },
] as const;

export function getOrderedWeekDays(
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): readonly EgyptianWeekdayMeta[] {
  const ordered: EgyptianWeekdayMeta[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const standardDay = ((weekStartDay + offset) % 7) as StandardWeekdayIndex;
    const dayMeta = STANDARD_WEEK_DAYS[standardDay];
    ordered.push({
      index: offset as EgyptianWeekdayIndex,
      standardDay,
      name: dayMeta.name,
      shortName: dayMeta.shortName,
    });
  }
  return ordered;
}

export interface WeekRange {
  start: DateOnlyString;
  end: DateOnlyString;
  days: readonly DateOnlyString[];
}

export interface MonthGridInfo {
  year: number;
  month: number;
  start: DateOnlyString;
  end: DateOnlyString;
  daysInMonth: number;
  gridDays: readonly DateOnlyString[];
}

export interface CairoDateTimeParts {
  date: DateOnlyString;
  time: TimeOnlyString;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_ONLY_REGEX = /^(\d{2}):(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * يحوّل الأرقام العربية الهندية والفارسية (٠-٩ / ۰-۹) والشرطة المائلة (/) إلى أرقام ASCII و(-)
 * مع الإبقاء على الأرقام والشرطات فقط بحد أقصى 10 خانات (YYYY-MM-DD).
 */
export function normalizeDateInputDigits(raw: string): string {
  const mapped = raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[/\\.\u2010-\u2015]/g, '-')
    .replace(/[^0-9-]/g, '');
  return mapped.slice(0, 10);
}

export function isValidDateOnly(value: string): value is DateOnlyString {
  const match = DATE_ONLY_REGEX.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function isValidTimeOnly(value: string): value is TimeOnlyString {
  const match = TIME_ONLY_REGEX.exec(value);
  if (!match) {
    return false;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

export function parseDateOnly(dateStr: DateOnlyString): {
  year: number;
  month: number;
  day: number;
} {
  if (!isValidDateOnly(dateStr)) {
    throw new Error(`تاريخ غير صالح (المتوقع YYYY-MM-DD): ${dateStr}`);
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  return {
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
  };
}

export function formatDateOnly(
  year: number,
  month: number,
  day: number,
): DateOnlyString {
  const formatted = `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
  if (!isValidDateOnly(formatted)) {
    throw new Error(`مكونات تاريخ غير صالحة: ${formatted}`);
  }
  return formatted;
}

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || typeof timeZone !== 'string') {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', {timeZone});
    return true;
  } catch {
    return false;
  }
}

function getDateTimePartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    partsFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function getCairoDateTimeParts(
  date: Date = new Date(),
  timeZone: string = DEFAULT_TIME_ZONE,
): CairoDateTimeParts {
  const parts = getDateTimePartsFormatter(timeZone).formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }

  const year = Number(lookup.year);
  const month = Number(lookup.month);
  const day = Number(lookup.day);
  const hour = Number(lookup.hour);
  const minute = Number(lookup.minute);

  return {
    date: formatDateOnly(year, month, day),
    time: `${pad2(hour)}:${pad2(minute)}` as TimeOnlyString,
    year,
    month,
    day,
    hour,
    minute,
  };
}

export function getCairoTodayDateOnly(
  now: Date = new Date(),
  timeZone: string = DEFAULT_TIME_ZONE,
): DateOnlyString {
  return getCairoDateTimeParts(now, timeZone).date;
}

/**
 * يحسب فرق التوقيت الفعلي للمنطقة الزمنية المحددة (الافتراضي Africa/Cairo)
 * بالدقائق مقارنةً بتوقيت UTC عند لحظة زمنية محددة (يتعامل تلقائيًا مع التوقيت الصيفي والشتوي).
 */
export function getCairoOffsetMinutes(
  date: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): number {
  const localParts = getCairoDateTimeParts(date, timeZone);
  const localAsUtcMs = Date.UTC(
    localParts.year,
    localParts.month - 1,
    localParts.day,
    localParts.hour,
    localParts.minute,
    0,
    0,
  );
  const utcMinuteAlignedMs =
    Math.floor(date.getTime() / 60_000) * 60_000;
  return Math.round((localAsUtcMs - utcMinuteAlignedMs) / 60_000);
}

export type CairoDateTimeConversionInvalidReason =
  | 'invalid_date_format'
  | 'invalid_time_format'
  | 'invalid_time_zone'
  | 'non_existent_time';

export type CairoDateTimeConversionResult =
  | {
      ok: true;
      date: Date;
      isRepeated: boolean;
    }
  | {
      ok: false;
      reason: CairoDateTimeConversionInvalidReason;
    };

/**
 * يحوّل تاريخًا ووقتًا محليًا في المنطقة الزمنية المحددة (الافتراضي Africa/Cairo)
 * إلى كائن Date (UTC instant) وفق السياسة المعتمدة:
 * - الوقت غير الموجود (فجوة بدء التوقيت الصيفي): يُرفض صراحةً دون إزاحة صامتة.
 * - الوقت المتكرر (انتهاء التوقيت الصيفي): يُختار الظهور الأول (الأسبق زمنيًا) مع isRepeated: true.
 */
export function cairoDateTimeToUtcDate(
  dateStr: DateOnlyString,
  timeStr: TimeOnlyString = '00:00',
  timeZone: string = DEFAULT_TIME_ZONE,
): CairoDateTimeConversionResult {
  if (!isValidDateOnly(dateStr)) {
    return {ok: false, reason: 'invalid_date_format'};
  }
  if (!isValidTimeOnly(timeStr)) {
    return {ok: false, reason: 'invalid_time_format'};
  }
  if (!isValidTimeZone(timeZone)) {
    return {ok: false, reason: 'invalid_time_zone'};
  }

  const {year, month, day} = parseDateOnly(dateStr);
  const [hourStr, minuteStr] = timeStr.split(':');
  const hour = Number(hourStr);
  const minute = Number(minuteStr);

  const wallUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const sampleInstantsMs = [
    wallUtcMs - 14 * 3_600_000,
    wallUtcMs,
    wallUtcMs + 14 * 3_600_000,
  ];

  const candidateMsSet = new Set<number>();
  for (const sampleMs of sampleInstantsMs) {
    const offsetMinutes = getCairoOffsetMinutes(new Date(sampleMs), timeZone);
    candidateMsSet.add(wallUtcMs - offsetMinutes * 60_000);
  }

  const sortedCandidates = Array.from(candidateMsSet).sort((a, b) => a - b);
  const matchingDates: Date[] = [];

  for (const candidateMs of sortedCandidates) {
    const candidateDate = new Date(candidateMs);
    const roundTrip = getCairoDateTimeParts(candidateDate, timeZone);
    if (roundTrip.date === dateStr && roundTrip.time === timeStr) {
      matchingDates.push(candidateDate);
    }
  }

  if (matchingDates.length === 0) {
    return {ok: false, reason: 'non_existent_time'};
  }

  return {
    ok: true,
    date: matchingDates[0],
    isRepeated: matchingDates.length > 1,
  };
}

function dateOnlyToUtcMs(dateStr: DateOnlyString): number {
  const {year, month, day} = parseDateOnly(dateStr);
  return Date.UTC(year, month - 1, day);
}

export function addDays(
  dateStr: DateOnlyString,
  days: number,
): DateOnlyString {
  const ms = dateOnlyToUtcMs(dateStr) + days * 86_400_000;
  const shifted = new Date(ms);
  return formatDateOnly(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

export function diffDays(
  fromDate: DateOnlyString,
  toDate: DateOnlyString,
): number {
  const fromMs = dateOnlyToUtcMs(fromDate);
  const toMs = dateOnlyToUtcMs(toDate);
  return Math.round((toMs - fromMs) / 86_400_000);
}

/**
 * يعيد فهرس اليوم نسبيًا لبداية الأسبوع المحددة (الافتراضي 6 = السبت).
 * عند الافتراضي: 0 = السبت، 1 = الأحد، ..., 6 = الجمعة.
 */
export function getEgyptianDayOfWeek(
  dateStr: DateOnlyString,
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): EgyptianWeekdayIndex {
  const jsDay = new Date(dateOnlyToUtcMs(dateStr)).getUTCDay();
  return (((jsDay - weekStartDay) + 7) % 7) as EgyptianWeekdayIndex;
}

export function getEgyptianDayName(dateStr: DateOnlyString): string {
  const jsDay = new Date(dateOnlyToUtcMs(dateStr)).getUTCDay();
  return STANDARD_WEEK_DAYS[jsDay].name;
}

export function getWeekRange(
  dateStr: DateOnlyString,
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): WeekRange {
  const dayOffsetFromWeekStart = getEgyptianDayOfWeek(dateStr, weekStartDay);
  const start = addDays(dateStr, -dayOffsetFromWeekStart);
  const days: DateOnlyString[] = [];
  for (let i = 0; i < 7; i += 1) {
    days.push(addDays(start, i));
  }
  return {
    start,
    end: days[6],
    days,
  };
}

export function shiftWeek(
  dateStr: DateOnlyString,
  deltaWeeks: number,
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): WeekRange {
  return getWeekRange(addDays(dateStr, deltaWeeks * 7), weekStartDay);
}

export function shiftMonth(
  year: number,
  month: number,
  deltaMonths: number,
): {year: number; month: number} {
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return {year: nextYear, month: nextMonth};
}

export function getMonthInfo(
  year: number,
  month: number,
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): MonthGridInfo {
  if (month < 1 || month > 12) {
    throw new Error(`شهر غير صالح: ${month}`);
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const start = formatDateOnly(year, month, 1);
  const end = formatDateOnly(year, month, daysInMonth);

  const leadingDays = getEgyptianDayOfWeek(start, weekStartDay);
  const gridStart = addDays(start, -leadingDays);
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  const gridDays: DateOnlyString[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    gridDays.push(addDays(gridStart, i));
  }

  return {
    year,
    month,
    start,
    end,
    daysInMonth,
    gridDays,
  };
}

const arabicFullDateFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const arabicShortDateFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
});

const arabicMonthYearFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});

export function formatArabicDate(dateStr: DateOnlyString): string {
  const {year, month, day} = parseDateOnly(dateStr);
  return arabicFullDateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)));
}

export function formatArabicShortDate(dateStr: DateOnlyString): string {
  const {year, month, day} = parseDateOnly(dateStr);
  return arabicShortDateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)));
}

export function formatArabicWeekRange(
  start: DateOnlyString,
  end: DateOnlyString,
): string {
  const startYear = parseDateOnly(start).year;
  const endYear = parseDateOnly(end).year;
  const startLabel = `${getEgyptianDayName(start)} ${formatArabicShortDate(start)}`;
  const endLabel = `${getEgyptianDayName(end)} ${formatArabicShortDate(end)}`;
  if (startYear === endYear) {
    return `${startLabel} – ${endLabel} ${endYear}`;
  }
  return `${startLabel} ${startYear} – ${endLabel} ${endYear}`;
}

export function formatArabicMonthYear(year: number, month: number): string {
  return arabicMonthYearFormatter.format(new Date(Date.UTC(year, month - 1, 15, 12)));
}
