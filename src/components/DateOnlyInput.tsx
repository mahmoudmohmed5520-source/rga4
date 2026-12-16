import {useEffect, useRef, useState, type Ref} from 'react';
import {AlertCircle, Calendar, ChevronLeft, ChevronRight} from 'lucide-react';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  formatArabicDate,
  formatArabicMonthYear,
  getCairoTodayDateOnly,
  getMonthInfo,
  getOrderedWeekDays,
  isValidDateOnly,
  normalizeDateInputDigits,
  parseDateOnly,
  shiftMonth,
  type StandardWeekdayIndex,
} from '@/src/domain/cairoCalendar';
import {AR_STRINGS} from '@/src/i18n/ar';

export interface DateOnlyInputProps {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  allowClear?: boolean;
  weekStartDay?: StandardWeekdayIndex;
  timeZone?: string;
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * حقل تاريخ يوم كامل (YYYY-MM-DD) مقاوم لانقلاب RTL في متصفحات Chromium/Edge العربية.
 * يعتمد على حقل نصي مضبوط بـ dir="ltr" مع تحويل تلقائي للأرقام العربية ومعاينة عربية فورية
 * وتقويم شهري منبثق خفيف دون مكتبات خارجية.
 */
export function DateOnlyInput({
  id,
  value,
  onChange,
  disabled = false,
  allowClear = false,
  weekStartDay = DEFAULT_WEEK_START_DAY,
  timeZone = DEFAULT_TIME_ZONE,
  inputRef,
}: DateOnlyInputProps) {
  const trimmed = value.trim();
  const isEmpty = trimmed.length === 0;
  const isValid = !isEmpty && isValidDateOnly(trimmed);
  const showInvalid = !isEmpty && !isValid;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const initialAnchor = isValid
    ? parseDateOnly(trimmed)
    : parseDateOnly(getCairoTodayDateOnly(new Date(), timeZone));
  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);

  useEffect(() => {
    if (!calendarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setCalendarOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setCalendarOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [calendarOpen]);

  const handleToggleCalendar = () => {
    if (disabled) return;
    if (!calendarOpen) {
      const target = isValid
        ? parseDateOnly(trimmed)
        : parseDateOnly(getCairoTodayDateOnly(new Date(), timeZone));
      setViewYear(target.year);
      setViewMonth(target.month);
    }
    setCalendarOpen((prev) => !prev);
  };

  const handleSelectDate = (dateStr: string) => {
    onChange(dateStr);
    setCalendarOpen(false);
  };

  const todayIso = getCairoTodayDateOnly(new Date(), timeZone);
  const orderedWeekDays = getOrderedWeekDays(weekStartDay);
  const monthInfo = calendarOpen
    ? getMonthInfo(viewYear, viewMonth, weekStartDay)
    : null;
  const helperId = `${id}-helper`;

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          dir="ltr"
          lang="en"
          autoComplete="off"
          maxLength={10}
          placeholder="YYYY-MM-DD"
          value={value}
          disabled={disabled}
          aria-invalid={showInvalid || undefined}
          aria-describedby={helperId}
          onChange={(event) =>
            onChange(normalizeDateInputDigits(event.target.value))
          }
          className={`rga-input flex-1 min-w-0 min-h-11 px-3 py-2 text-sm font-mono tabular-nums text-left [unicode-bidi:isolate] disabled:opacity-45 ${
            showInvalid ? 'border-[var(--status-danger-border)]' : ''
          }`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={handleToggleCalendar}
          aria-label={AR_STRINGS.dateInput.openCalendarAria}
          aria-expanded={calendarOpen}
          className="rga-btn-secondary w-11 h-11 inline-flex items-center justify-center shrink-0 disabled:opacity-45 rga-focus-ring"
        >
          <Calendar className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <p
        id={helperId}
        className={`text-xs flex items-start gap-1.5 leading-snug ${
          showInvalid
            ? 'text-[var(--status-danger)] font-medium'
            : 'text-[var(--text-secondary)]'
        }`}
      >
        {showInvalid ? (
          <>
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{AR_STRINGS.dateInput.invalidFormatHint}</span>
          </>
        ) : isValid ? (
          <span>{formatArabicDate(trimmed)}</span>
        ) : (
          <span>{AR_STRINGS.dateInput.formatHint}</span>
        )}
      </p>

      {calendarOpen && monthInfo && (
        <div
          role="dialog"
          aria-label={AR_STRINGS.dateInput.calendarDialogAria}
          className="absolute top-full right-0 mt-2 z-40 w-72 max-w-[calc(100vw-2rem)] rga-card border-[var(--border-strong)] p-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const prev = shiftMonth(viewYear, viewMonth, -1);
                setViewYear(prev.year);
                setViewMonth(prev.month);
              }}
              aria-label={AR_STRINGS.dateInput.prevMonthAria}
              className="rga-btn-secondary w-9 h-9 inline-flex items-center justify-center rga-focus-ring"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {formatArabicMonthYear(viewYear, viewMonth)}
            </span>
            <button
              type="button"
              onClick={() => {
                const next = shiftMonth(viewYear, viewMonth, 1);
                setViewYear(next.year);
                setViewMonth(next.month);
              }}
              aria-label={AR_STRINGS.dateInput.nextMonthAria}
              className="rga-btn-secondary w-9 h-9 inline-flex items-center justify-center rga-focus-ring"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[var(--text-secondary)]">
            {orderedWeekDays.map((dayMeta) => (
              <span key={dayMeta.standardDay} className="py-1 truncate">
                {dayMeta.shortName}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthInfo.gridDays.map((dayIso) => {
              const parts = parseDateOnly(dayIso);
              const isCurrentMonth =
                parts.year === viewYear && parts.month === viewMonth;
              const isSelected = isValid && trimmed === dayIso;
              const isToday = dayIso === todayIso;

              return (
                <button
                  key={dayIso}
                  type="button"
                  onClick={() => handleSelectDate(dayIso)}
                  aria-pressed={isSelected}
                  className={`h-9 rounded-2xl text-xs font-medium tabular-nums transition-colors rga-focus-ring ${
                    isSelected
                      ? 'bg-[var(--cta-primary-bg)] text-[var(--cta-primary-text)] font-bold'
                      : isToday
                        ? 'border border-[var(--accent-brand)] text-[var(--accent-brand)] hover:bg-[var(--bg-hover)]'
                        : isCurrentMonth
                          ? 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                          : 'text-[var(--text-secondary)] opacity-50 hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {parts.day}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => handleSelectDate(todayIso)}
              className="rga-btn-secondary min-h-9 px-3 py-1 text-xs font-medium rga-focus-ring"
            >
              {AR_STRINGS.common.today}
            </button>
            {allowClear && !isEmpty && (
              <button
                type="button"
                onClick={() => handleSelectDate('')}
                className="rga-btn-danger min-h-9 px-3 py-1 text-xs font-medium rga-focus-ring"
              >
                {AR_STRINGS.common.clear}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
