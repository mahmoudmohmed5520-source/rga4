import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {DateOnlyInput} from '@/src/components/DateOnlyInput';
import {formatStorageErrorMessage} from '@/src/db/database';
import {
  createRecurringClass,
  deleteClassException,
  deleteRecurringClassCascade,
  loadWeeklyScheduleSnapshot,
  updateRecurringClass,
  upsertClassException,
} from '@/src/db/weeklyScheduleStore';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  formatArabicDate,
  formatArabicShortDate,
  formatArabicWeekRange,
  getCairoTodayDateOnly,
  getOrderedWeekDays,
  STANDARD_WEEK_DAYS,
  type DateOnlyString,
  type StandardWeekdayIndex,
} from '@/src/domain/cairoCalendar';
import type {SubjectRecord} from '@/src/domain/curriculum';
import {
  generateWeekSchedule,
  resolveWeekAnchorForDate,
  shiftScheduleWeekAnchor,
  type ClassExceptionRecord,
  type RecurringClassRecord,
  type ScheduledClassOccurrence,
} from '@/src/domain/weeklySchedule';
import {AR_STRINGS} from '@/src/i18n/ar';

function renderSourceIcon(source: ScheduledClassOccurrence['source']) {
  switch (source) {
    case 'recurring':
      return (
        <Repeat
          className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0"
          aria-hidden="true"
        />
      );
    case 'modified':
      return (
        <Pencil
          className="w-3.5 h-3.5 text-[var(--status-warning)] shrink-0"
          aria-hidden="true"
        />
      );
    case 'added':
      return (
        <Sparkles
          className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0"
          aria-hidden="true"
        />
      );
  }
}

export function WeeklyScheduleSection() {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [recurringClasses, setRecurringClasses] = useState<
    RecurringClassRecord[]
  >([]);
  const [exceptions, setExceptions] = useState<ClassExceptionRecord[]>([]);
  const [timeZone, setTimeZone] = useState<string>(DEFAULT_TIME_ZONE);
  const [weekStartDay, setWeekStartDay] = useState<StandardWeekdayIndex>(
    DEFAULT_WEEK_START_DAY,
  );
  const [hasMissingDbSettings, setHasMissingDbSettings] = useState(false);
  const [anchorDate, setAnchorDate] = useState<DateOnlyString>(() =>
    getCairoTodayDateOnly(),
  );

  const recTitleInputRef = useRef<HTMLInputElement | null>(null);
  const inlineEditFormRef = useRef<HTMLFormElement | null>(null);
  const occOverrideDateInputRef = useRef<HTMLInputElement | null>(null);

  // نموذج الدرس المتكرر (إضافة / تعديل)
  const [editingRecurringId, setEditingRecurringId] = useState<string | null>(
    null,
  );
  const [recSubjectId, setRecSubjectId] = useState('');
  const [recLessonTitle, setRecLessonTitle] = useState('');
  const [recTeacherName, setRecTeacherName] = useState('');
  const [recDays, setRecDays] = useState<StandardWeekdayIndex[]>([]);
  const [recTime, setRecTime] = useState('');
  const [recNotes, setRecNotes] = useState('');
  const [recErrors, setRecErrors] = useState<string[]>([]);
  const [recNotice, setRecNotice] = useState<string | null>(null);
  const [confirmDeleteRecId, setConfirmDeleteRecId] = useState<string | null>(
    null,
  );

  // نموذج الدرس الاستثنائي ليوم محدد ('added')
  const [oneOffSubjectId, setOneOffSubjectId] = useState('');
  const [oneOffLessonTitle, setOneOffLessonTitle] = useState('');
  const [oneOffDate, setOneOffDate] = useState<string>(() =>
    getCairoTodayDateOnly(),
  );
  const [oneOffTime, setOneOffTime] = useState('');
  const [oneOffTeacher, setOneOffTeacher] = useState('');
  const [oneOffNotes, setOneOffNotes] = useState('');
  const [oneOffErrors, setOneOffErrors] = useState<string[]>([]);
  const [oneOffNotice, setOneOffNotice] = useState<string | null>(null);

  // نموذج تعديل موعد واحد فقط ('modified')
  const [editingOccurrence, setEditingOccurrence] =
    useState<ScheduledClassOccurrence | null>(null);
  const [occOverrideDate, setOccOverrideDate] = useState('');
  const [occLessonTitle, setOccLessonTitle] = useState('');
  const [occTime, setOccTime] = useState('');
  const [occNotes, setOccNotes] = useState('');
  const [occErrors, setOccErrors] = useState<string[]>([]);
  const [weekNotice, setWeekNotice] = useState<string | null>(null);
  const [weekError, setWeekError] = useState<string | null>(null);
  const [highlightedDate, setHighlightedDate] = useState<DateOnlyString | null>(
    null,
  );

  const toErrorMessage = (error: unknown) =>
    formatStorageErrorMessage(error) ||
    AR_STRINGS.weeklySchedule.actionFailedGeneric;

  const scrollToScheduleDay = (dateStr: DateOnlyString) => {
    if (typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-schedule-date="${dateStr}"]`)
        ?.scrollIntoView?.({block: 'nearest'});
    });
  };

  const refreshSchedule = async (syncAnchorFromSettings = false) => {
    const snapshot = await loadWeeklyScheduleSnapshot();
    setSubjects(snapshot.subjects);
    setRecurringClasses(snapshot.recurringClasses);
    setExceptions(snapshot.exceptions);
    setTimeZone(snapshot.timeZone);
    setWeekStartDay(snapshot.weekStartDay);
    setHasMissingDbSettings(
      snapshot.calendarSettingsFromDb.timeZone === null ||
        snapshot.calendarSettingsFromDb.weekStartDay === null,
    );

    if (syncAnchorFromSettings) {
      const todayInConfiguredTz = getCairoTodayDateOnly(
        new Date(),
        snapshot.timeZone,
      );
      setAnchorDate(todayInConfiguredTz);
      setOneOffDate(todayInConfiguredTz);
    }

    if (snapshot.subjects.length > 0) {
      setRecSubjectId((prev) =>
        prev && snapshot.subjects.some((s) => s.id === prev)
          ? prev
          : snapshot.subjects[0].id,
      );
      setOneOffSubjectId((prev) =>
        prev && snapshot.subjects.some((s) => s.id === prev)
          ? prev
          : snapshot.subjects[0].id,
      );
    }
  };

  useEffect(() => {
    let active = true;
    loadWeeklyScheduleSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setSubjects(snapshot.subjects);
        setRecurringClasses(snapshot.recurringClasses);
        setExceptions(snapshot.exceptions);
        setTimeZone(snapshot.timeZone);
        setWeekStartDay(snapshot.weekStartDay);
        setHasMissingDbSettings(
          snapshot.calendarSettingsFromDb.timeZone === null ||
            snapshot.calendarSettingsFromDb.weekStartDay === null,
        );
        const todayInConfiguredTz = getCairoTodayDateOnly(
          new Date(),
          snapshot.timeZone,
        );
        setAnchorDate(todayInConfiguredTz);
        setOneOffDate(todayInConfiguredTz);
        if (snapshot.subjects.length > 0) {
          setRecSubjectId(snapshot.subjects[0].id);
          setOneOffSubjectId(snapshot.subjects[0].id);
        }
      })
      .catch((error) => {
        if (!active) return;
        setWeekError(toErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!editingOccurrence) return;
    inlineEditFormRef.current?.scrollIntoView?.({block: 'nearest'});
    occOverrideDateInputRef.current?.focus?.();
  }, [editingOccurrence?.occurrenceKey]);

  const orderedDays = useMemo(
    () => getOrderedWeekDays(weekStartDay),
    [weekStartDay],
  );

  const subjectMap = useMemo(() => {
    const map = new Map<string, SubjectRecord>();
    for (const sub of subjects) {
      map.set(sub.id, sub);
    }
    return map;
  }, [subjects]);

  const weekSchedule = useMemo(
    () =>
      generateWeekSchedule({
        anchorDate,
        recurringClasses,
        exceptions,
        weekStartDay,
        timeZone,
      }),
    [anchorDate, recurringClasses, exceptions, weekStartDay, timeZone],
  );

  const toggleRecurringDay = (day: StandardWeekdayIndex) => {
    setRecDays((prev) =>
      prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day],
    );
  };

  const resetRecurringForm = () => {
    setEditingRecurringId(null);
    setRecLessonTitle('');
    setRecTeacherName('');
    setRecDays([]);
    setRecTime('');
    setRecNotes('');
    setRecErrors([]);
  };

  const handleSubmitRecurring = async (event: FormEvent) => {
    event.preventDefault();
    setRecErrors([]);
    setRecNotice(null);

    const payload = {
      subjectId: recSubjectId,
      lessonTitle: recLessonTitle,
      teacherName: recTeacherName || undefined,
      daysOfWeek: recDays,
      time: recTime || undefined,
      notes: recNotes || undefined,
    };

    try {
      const result = editingRecurringId
        ? await updateRecurringClass(editingRecurringId, payload)
        : await createRecurringClass(payload);

      if (!result.ok) {
        setRecErrors(result.errors);
        return;
      }

      await refreshSchedule(false);
      resetRecurringForm();
      setRecNotice(AR_STRINGS.weeklySchedule.recurringSavedNotice);
    } catch (error) {
      setRecErrors([toErrorMessage(error)]);
    }
  };

  const handleStartEditRecurring = (item: RecurringClassRecord) => {
    setEditingRecurringId(item.id);
    setRecSubjectId(item.subjectId);
    setRecLessonTitle(item.lessonTitle);
    setRecTeacherName(item.teacherName ?? '');
    setRecDays([...item.daysOfWeek]);
    setRecTime(item.time ?? '');
    setRecNotes(item.notes ?? '');
    setRecErrors([]);
    setRecNotice(null);
  };

  const handleConfirmDeleteRecurring = async (id: string) => {
    setRecErrors([]);
    setRecNotice(null);
    try {
      const result = await deleteRecurringClassCascade(id);
      if (!result.ok) {
        setRecErrors(result.errors);
        return;
      }
      await refreshSchedule(false);
      setConfirmDeleteRecId(null);
      if (editingRecurringId === id) {
        resetRecurringForm();
      }
      if (editingOccurrence?.recurringClassId === id) {
        setEditingOccurrence(null);
      }
      setRecNotice(AR_STRINGS.weeklySchedule.recurringDeletedNotice);
    } catch (error) {
      setRecErrors([toErrorMessage(error)]);
    }
  };

  const handleSubmitOneOff = async (event: FormEvent) => {
    event.preventDefault();
    setOneOffErrors([]);
    setOneOffNotice(null);

    try {
      const result = await upsertClassException({
        type: 'added',
        subjectId: oneOffSubjectId,
        lessonTitle: oneOffLessonTitle,
        originalDate: oneOffDate,
        time: oneOffTime || undefined,
        teacherName: oneOffTeacher || undefined,
        notes: oneOffNotes || undefined,
      });

      if (!result.ok) {
        setOneOffErrors(result.errors);
        return;
      }

      const savedDate = result.data.overrideDate || result.data.originalDate;
      const savedTitle = result.data.lessonTitle || oneOffLessonTitle.trim();
      const {anchorDate: nextAnchor, weekChanged} = resolveWeekAnchorForDate(
        anchorDate,
        savedDate,
        weekStartDay,
      );

      await refreshSchedule(false);
      if (weekChanged) {
        setAnchorDate(nextAnchor);
      }

      const notice = AR_STRINGS.weeklySchedule.oneOffAddedWithDate(
        savedTitle,
        formatArabicDate(savedDate),
        savedDate,
        weekChanged,
      );
      setOneOffLessonTitle('');
      setOneOffTime('');
      setOneOffTeacher('');
      setOneOffNotes('');
      setOneOffNotice(notice);
      setWeekNotice(notice);
      setWeekError(null);
      setHighlightedDate(savedDate);
      scrollToScheduleDay(savedDate);
    } catch (error) {
      setOneOffErrors([toErrorMessage(error)]);
    }
  };

  const handleCancelOccurrence = async (occ: ScheduledClassOccurrence) => {
    if (!occ.recurringClassId) {
      setWeekError(AR_STRINGS.weeklySchedule.validation.recurringNotFound);
      return;
    }
    setWeekNotice(null);
    setWeekError(null);
    try {
      const result = await upsertClassException({
        type: 'cancelled',
        recurringClassId: occ.recurringClassId,
        originalDate: occ.originalDate,
      });
      if (!result.ok) {
        setWeekError(
          result.errors.join(' ') ||
            AR_STRINGS.weeklySchedule.actionFailedGeneric,
        );
        return;
      }
      if (editingOccurrence?.occurrenceKey === occ.occurrenceKey) {
        setEditingOccurrence(null);
      }
      await refreshSchedule(false);
      setWeekNotice(AR_STRINGS.weeklySchedule.occurrenceCancelledNotice);
    } catch (error) {
      setWeekError(toErrorMessage(error));
    }
  };

  const handleStartModifyOccurrence = (occ: ScheduledClassOccurrence) => {
    if (editingOccurrence?.occurrenceKey === occ.occurrenceKey) {
      setEditingOccurrence(null);
      setOccErrors([]);
      return;
    }
    setEditingOccurrence(occ);
    setOccOverrideDate(occ.date);
    setOccLessonTitle(occ.lessonTitle);
    setOccTime(occ.time ?? '');
    setOccNotes(occ.notes ?? '');
    setOccErrors([]);
    setWeekNotice(null);
    setWeekError(null);
  };

  const handleSaveModifyOccurrence = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingOccurrence?.recurringClassId) {
      setOccErrors([AR_STRINGS.weeklySchedule.validation.recurringNotFound]);
      return;
    }
    setOccErrors([]);
    setWeekNotice(null);
    setWeekError(null);

    try {
      const trimmedOverride = occOverrideDate.trim();
      const result = await upsertClassException({
        type: 'modified',
        recurringClassId: editingOccurrence.recurringClassId,
        originalDate: editingOccurrence.originalDate,
        overrideDate:
          trimmedOverride && trimmedOverride !== editingOccurrence.originalDate
            ? trimmedOverride
            : undefined,
        lessonTitle: occLessonTitle,
        time: occTime || undefined,
        clearTime: occTime.trim() === '',
        notes: occNotes || undefined,
      });

      if (!result.ok) {
        setOccErrors(result.errors);
        return;
      }

      const savedDate = result.data.overrideDate || result.data.originalDate;
      const {anchorDate: nextAnchor, weekChanged} = resolveWeekAnchorForDate(
        anchorDate,
        savedDate,
        weekStartDay,
      );

      await refreshSchedule(false);
      if (weekChanged) {
        setAnchorDate(nextAnchor);
      }
      setEditingOccurrence(null);
      setWeekNotice(
        AR_STRINGS.weeklySchedule.occurrenceModifiedWithDate(
          formatArabicDate(savedDate),
          savedDate,
          weekChanged,
        ),
      );
      setHighlightedDate(savedDate);
      scrollToScheduleDay(savedDate);
    } catch (error) {
      setOccErrors([toErrorMessage(error)]);
    }
  };

  const handleDeleteException = async (
    exceptionId: string,
    noticeText: string,
  ) => {
    setWeekNotice(null);
    setWeekError(null);
    try {
      const result = await deleteClassException(exceptionId);
      if (!result.ok) {
        setWeekError(
          result.errors.join(' ') ||
            AR_STRINGS.weeklySchedule.actionFailedGeneric,
        );
        return;
      }
      await refreshSchedule(false);
      setWeekNotice(noticeText);
    } catch (error) {
      setWeekError(toErrorMessage(error));
    }
  };

  if (loading) {
    return (
      <div className="rga-card p-6 text-sm text-[var(--text-secondary)] flex items-center gap-2">
        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.weeklySchedule.pageLoading}</span>
      </div>
    );
  }

  const weekStartDayName = STANDARD_WEEK_DAYS[weekStartDay].name;
  const formattedWeekRange = formatArabicWeekRange(
    weekSchedule.weekRange.start,
    weekSchedule.weekRange.end,
  );

  return (
    <div className="space-y-6">
      {/* ترويسة الجدول وإعدادات التقويم المقروءة من القاعدة */}
      <section className="rga-card-featured p-6 space-y-3">
        <div className="flex items-start gap-3">
          <CalendarClock
            className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <h2 className="text-xl text-[var(--text-primary)]">
              {AR_STRINGS.weeklySchedule.sectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {AR_STRINGS.weeklySchedule.sectionSubtitle}
            </p>
            <p className="text-xs text-[var(--text-primary)] font-medium tabular-nums pt-1">
              {AR_STRINGS.weeklySchedule.settingsBannerLabel(
                timeZone,
                weekStartDayName,
              )}
            </p>
            {hasMissingDbSettings && (
              <p className="text-xs text-[var(--status-warning)] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{AR_STRINGS.weeklySchedule.settingsMissingWarning}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {subjects.length === 0 && (
        <div className="rga-card p-4 border-[var(--status-warning-border)] text-sm text-[var(--status-warning)] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{AR_STRINGS.weeklySchedule.noSubjectsWarning}</span>
        </div>
      )}

      {/* نماذج إضافة درس متكرر ودرس استثنائي + قائمة القواعد المتكررة */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* نموذج الدرس المتكرر */}
          <section className="rga-card p-6 space-y-4">
            <h3 className="text-lg text-[var(--text-primary)]">
              {editingRecurringId
                ? AR_STRINGS.weeklySchedule.recurringFormEditTitle
                : AR_STRINGS.weeklySchedule.recurringFormAddTitle}
            </h3>

            <form onSubmit={handleSubmitRecurring} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="rec-subject"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.weeklySchedule.subjectLabel}
                </label>
                <select
                  id="rec-subject"
                  value={recSubjectId}
                  onChange={(e) => setRecSubjectId(e.target.value)}
                  disabled={subjects.length === 0}
                  className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                >
                  {subjects.length === 0 ? (
                    <option value="">
                      {AR_STRINGS.weeklySchedule.subjectPlaceholder}
                    </option>
                  ) : (
                    subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="rec-title"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.weeklySchedule.lessonTitleLabel}
                </label>
                <input
                  ref={recTitleInputRef}
                  id="rec-title"
                  type="text"
                  value={recLessonTitle}
                  onChange={(e) => setRecLessonTitle(e.target.value)}
                  placeholder={AR_STRINGS.weeklySchedule.lessonTitlePlaceholder}
                  className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="rec-teacher"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.teacherNameLabel}
                  </label>
                  <input
                    id="rec-teacher"
                    type="text"
                    value={recTeacherName}
                    onChange={(e) => setRecTeacherName(e.target.value)}
                    placeholder={
                      AR_STRINGS.weeklySchedule.teacherNamePlaceholder
                    }
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="rec-time"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.timeLabel}
                  </label>
                  <input
                    id="rec-time"
                    type="time"
                    value={recTime}
                    onChange={(e) => setRecTime(e.target.value)}
                    dir="ltr"
                    lang="en"
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums text-left [unicode-bidi:isolate]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  {AR_STRINGS.weeklySchedule.daysOfWeekLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {orderedDays.map((dayMeta) => {
                    const active = recDays.includes(dayMeta.standardDay);
                    return (
                      <button
                        key={dayMeta.standardDay}
                        type="button"
                        onClick={() => toggleRecurringDay(dayMeta.standardDay)}
                        aria-pressed={active}
                        className={`min-h-10 px-3 py-1.5 rounded-2xl border text-xs font-semibold transition-colors whitespace-nowrap rga-focus-ring ${
                          active
                            ? 'border-[var(--accent-brand)] bg-[var(--bg-active-soft)] text-[var(--accent-brand)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {dayMeta.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="rec-notes"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.weeklySchedule.notesLabel}
                </label>
                <input
                  id="rec-notes"
                  type="text"
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
                  placeholder={AR_STRINGS.weeklySchedule.notesPlaceholder}
                  className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                />
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                {AR_STRINGS.weeklySchedule.timeHint}
              </p>

              {recErrors.length > 0 && (
                <div
                  role="alert"
                  className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs text-[var(--status-danger)] space-y-1"
                >
                  {recErrors.map((err) => (
                    <p key={err} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{err}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={subjects.length === 0}
                  className="rga-btn-primary min-h-11 px-6 py-2 disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 rga-focus-ring"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {editingRecurringId
                      ? AR_STRINGS.weeklySchedule.saveRecurringButton
                      : AR_STRINGS.weeklySchedule.addRecurringButton}
                  </span>
                </button>

                {editingRecurringId && (
                  <button
                    type="button"
                    onClick={resetRecurringForm}
                    className="rga-btn-secondary min-h-11 px-4 py-2 text-sm whitespace-nowrap rga-focus-ring"
                  >
                    {AR_STRINGS.common.cancel}
                  </button>
                )}

                {recNotice && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-success)]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{recNotice}</span>
                  </span>
                )}
              </div>
            </form>

            {/* قائمة قواعد التكرار المسجلة */}
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <h4 className="text-lg text-[var(--text-primary)]">
                {AR_STRINGS.weeklySchedule.recurringListTitle}
              </h4>
              {recurringClasses.length === 0 ? (
                <div className="rga-surface-muted p-4 space-y-3">
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    {AR_STRINGS.weeklySchedule.recurringListEmpty}
                  </p>
                  {subjects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => recTitleInputRef.current?.focus()}
                      className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 rga-focus-ring"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{AR_STRINGS.weeklySchedule.recurringEmptyCta}</span>
                    </button>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {recurringClasses.map((item) => {
                    const subjectName =
                      subjectMap.get(item.subjectId)?.name ??
                      AR_STRINGS.common.notSpecified;
                    const dayNames = orderedDays
                      .filter((d) => item.daysOfWeek.includes(d.standardDay))
                      .map((d) => d.name)
                      .join('، ');
                    const isDeleting = confirmDeleteRecId === item.id;

                    return (
                      <li key={item.id} className="py-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {subjectName} · {item.lessonTitle}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                              {dayNames} ·{' '}
                              {item.time ??
                                AR_STRINGS.weeklySchedule.fullDayLabel}
                              {item.teacherName
                                ? ` · ${item.teacherName}`
                                : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditRecurring(item)}
                              aria-label={`${AR_STRINGS.common.edit} ${item.lessonTitle}`}
                              className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteRecId(
                                  isDeleting ? null : item.id,
                                )
                              }
                              aria-label={`${AR_STRINGS.common.delete} ${item.lessonTitle}`}
                              className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {isDeleting && (
                          <div className="pt-3 border-t border-[var(--status-danger-border)] flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-[var(--status-danger)] inline-flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>
                                {AR_STRINGS.weeklySchedule.recurringDeleteWarning(
                                  item.lessonTitle,
                                )}
                              </span>
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleConfirmDeleteRecurring(item.id)
                                }
                                className="rga-btn-danger min-h-10 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rga-focus-ring"
                              >
                                {AR_STRINGS.common.confirmDelete}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRecId(null)}
                                className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs whitespace-nowrap rga-focus-ring"
                              >
                                {AR_STRINGS.common.cancel}
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {/* نموذج الدرس الاستثنائي ليوم محدد */}
          <section className="rga-card p-6 space-y-4">
            <h3 className="text-lg text-[var(--text-primary)]">
              {AR_STRINGS.weeklySchedule.addOneOffTitle}
            </h3>

            <form onSubmit={handleSubmitOneOff} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="oneoff-subject"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.subjectLabel}
                  </label>
                  <select
                    id="oneoff-subject"
                    value={oneOffSubjectId}
                    onChange={(e) => setOneOffSubjectId(e.target.value)}
                    disabled={subjects.length === 0}
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                  >
                    {subjects.length === 0 ? (
                      <option value="">
                        {AR_STRINGS.weeklySchedule.subjectPlaceholder}
                      </option>
                    ) : (
                      subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="oneoff-title"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.lessonTitleLabel}
                  </label>
                  <input
                    id="oneoff-title"
                    type="text"
                    value={oneOffLessonTitle}
                    onChange={(e) => setOneOffLessonTitle(e.target.value)}
                    placeholder={AR_STRINGS.weeklySchedule.lessonTitlePlaceholder}
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label
                    htmlFor="oneoff-date"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.oneOffDateLabel}
                  </label>
                  <DateOnlyInput
                    id="oneoff-date"
                    value={oneOffDate}
                    onChange={setOneOffDate}
                    disabled={subjects.length === 0}
                    weekStartDay={weekStartDay}
                    timeZone={timeZone}
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label
                    htmlFor="oneoff-time"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.timeLabel}
                  </label>
                  <input
                    id="oneoff-time"
                    type="time"
                    value={oneOffTime}
                    onChange={(e) => setOneOffTime(e.target.value)}
                    dir="ltr"
                    lang="en"
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums text-left [unicode-bidi:isolate]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="oneoff-teacher"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.teacherNameLabel}
                  </label>
                  <input
                    id="oneoff-teacher"
                    type="text"
                    value={oneOffTeacher}
                    onChange={(e) => setOneOffTeacher(e.target.value)}
                    placeholder={
                      AR_STRINGS.weeklySchedule.teacherNamePlaceholder
                    }
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="oneoff-notes"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {AR_STRINGS.weeklySchedule.notesLabel}
                  </label>
                  <input
                    id="oneoff-notes"
                    type="text"
                    value={oneOffNotes}
                    onChange={(e) => setOneOffNotes(e.target.value)}
                    placeholder={AR_STRINGS.weeklySchedule.notesPlaceholder}
                    className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                  />
                </div>
              </div>

              {oneOffErrors.length > 0 && (
                <div
                  role="alert"
                  className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs text-[var(--status-danger)] space-y-1"
                >
                  {oneOffErrors.map((err) => (
                    <p key={err} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{err}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={subjects.length === 0}
                  className="rga-btn-secondary min-h-11 px-4 py-2 disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap rga-focus-ring"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{AR_STRINGS.weeklySchedule.addOneOffButton}</span>
                </button>
                {oneOffNotice && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-success)]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{oneOffNotice}</span>
                  </span>
                )}
              </div>
            </form>
          </section>
        </div>

        {/* عمود عرض الأسبوع والاستثناءات */}
        <section className="lg:col-span-7 rga-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div className="space-y-1">
              <h3 className="text-xl text-[var(--text-primary)]">
                {AR_STRINGS.weeklySchedule.weekViewTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-primary)] font-medium tabular-nums">
                {formattedWeekRange}
              </p>
              <p
                className="text-xs text-[var(--text-secondary)] font-mono tabular-nums"
                dir="ltr"
              >
                {AR_STRINGS.weeklySchedule.weekRangeSummary(
                  weekSchedule.weekRange.start,
                  weekSchedule.weekRange.end,
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setAnchorDate((prev) => shiftScheduleWeekAnchor(prev, -1))
                }
                className="rga-btn-secondary min-h-11 px-3 py-2 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap rga-focus-ring"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                <span>{AR_STRINGS.weeklySchedule.prevWeekButton}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnchorDate(getCairoTodayDateOnly(new Date(), timeZone))
                }
                className="rga-btn-secondary min-h-11 px-3 py-2 text-xs font-semibold whitespace-nowrap rga-focus-ring"
              >
                {AR_STRINGS.weeklySchedule.currentWeekButton}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnchorDate((prev) => shiftScheduleWeekAnchor(prev, 1))
                }
                className="rga-btn-secondary min-h-11 px-3 py-2 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap rga-focus-ring"
              >
                <span>{AR_STRINGS.weeklySchedule.nextWeekButton}</span>
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {weekNotice && (
            <p
              role="status"
              className="text-xs sm:text-sm font-medium text-[var(--status-success)] flex items-start gap-2"
            >
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{weekNotice}</span>
            </p>
          )}

          {weekError && (
            <div
              role="alert"
              className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs sm:text-sm text-[var(--status-danger)] flex flex-wrap items-center justify-between gap-3"
            >
              <p className="flex items-start gap-2 min-w-0">
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{weekError}</span>
              </p>
              <button
                type="button"
                onClick={() => setWeekError(null)}
                className="rga-btn-secondary min-h-9 px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 rga-focus-ring"
              >
                {AR_STRINGS.alerts.dismissAlert}
              </button>
            </div>
          )}

          <div className="divide-y divide-[var(--border-subtle)]">
            {weekSchedule.days.map((day) => {
              const isHighlighted = highlightedDate === day.date;
              return (
              <div
                key={day.date}
                data-schedule-date={day.date}
                className={`py-4 first:pt-0 last:pb-0 space-y-3 ${
                  isHighlighted
                    ? 'bg-[var(--bg-surface-muted)] rounded-2xl px-3 border-s-4 border-[var(--accent-brand)] my-2 first:pt-4 last:pb-4'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-lg text-[var(--text-primary)]">
                    {day.dayMeta.name} · {formatArabicShortDate(day.date)}
                  </h4>
                  <span
                    className="text-xs font-mono text-[var(--text-secondary)] tabular-nums"
                    dir="ltr"
                  >
                    {day.date}
                  </span>
                </div>

                {day.occurrences.length === 0 &&
                day.cancelledOccurrences.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    {AR_STRINGS.weeklySchedule.dayEmptyLabel}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {day.occurrences.map((occ) => {
                      const subjectName =
                        subjectMap.get(occ.subjectId)?.name ??
                        AR_STRINGS.common.notSpecified;
                      const sourceLabel =
                        AR_STRINGS.weeklySchedule.sourceLabels[occ.source];
                      const isNonExistentDst = occ.dstStatus === 'non_existent';
                      const isRepeatedDst = occ.dstStatus === 'repeated';
                      const isEditing =
                        editingOccurrence?.occurrenceKey === occ.occurrenceKey;
                      const editFormId = `edit-occurrence-${occ.occurrenceKey.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

                      return (
                        <li
                          key={occ.occurrenceKey}
                          className={`rga-surface-muted p-4 space-y-4 ${
                            isEditing
                              ? 'border-[var(--accent-brand)]'
                              : isNonExistentDst
                                ? 'border-dashed border-[var(--status-warning-border)]'
                                : ''
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="min-w-0 space-y-1.5">
                            <p
                              className={`text-sm font-semibold ${
                                isNonExistentDst
                                  ? 'text-[var(--text-secondary)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {subjectName} · {occ.lessonTitle}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-2 tabular-nums">
                              <span
                                className={
                                  isNonExistentDst ? 'line-through' : undefined
                                }
                              >
                                {occ.time ??
                                  AR_STRINGS.weeklySchedule.fullDayLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                                {renderSourceIcon(occ.source)}
                                <span>{sourceLabel}</span>
                              </span>
                              {occ.teacherName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{occ.teacherName}</span>
                                </>
                              )}
                            </p>
                            {isNonExistentDst && (
                              <p className="text-xs font-medium text-[var(--status-warning)] flex items-start gap-1.5">
                                <AlertTriangle
                                  className="w-4 h-4 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {AR_STRINGS.weeklySchedule.dstNonExistentMarker}
                                </span>
                              </p>
                            )}
                            {isRepeatedDst && (
                              <p className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5">
                                <Clock
                                  className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {AR_STRINGS.weeklySchedule.dstRepeatedMarker}
                                </span>
                              </p>
                            )}
                            {occ.notes && (
                              <p className="text-xs text-[var(--text-secondary)]">
                                {occ.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {occ.source !== 'added' && (
                              <>
                                <button
                                  type="button"
                                  aria-expanded={isEditing}
                                  aria-controls={editFormId}
                                  onClick={() =>
                                    handleStartModifyOccurrence(occ)
                                  }
                                  className={`min-h-10 px-3 py-1.5 rounded-2xl border text-xs font-medium whitespace-nowrap transition-colors rga-focus-ring ${
                                    isEditing
                                      ? 'bg-[var(--bg-active-soft)] border-[var(--accent-brand)] text-[var(--accent-brand)]'
                                      : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]'
                                  }`}
                                >
                                  {isEditing
                                    ? AR_STRINGS.weeklySchedule
                                        .closeEditOccurrenceAction
                                    : AR_STRINGS.weeklySchedule
                                        .editOccurrenceAction}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCancelOccurrence(occ)
                                  }
                                  className="rga-btn-danger min-h-10 px-3 py-1.5 text-xs font-medium whitespace-nowrap rga-focus-ring"
                                >
                                  {
                                    AR_STRINGS.weeklySchedule
                                      .cancelOccurrenceAction
                                  }
                                </button>
                              </>
                            )}

                            {occ.source === 'modified' && occ.exceptionId && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDeleteException(
                                    occ.exceptionId!,
                                    AR_STRINGS.weeklySchedule
                                      .occurrenceRestoredNotice,
                                  )
                                }
                                className="rga-btn-secondary min-h-10 px-3 py-1.5 text-xs inline-flex items-center gap-1 whitespace-nowrap rga-focus-ring"
                              >
                                <RotateCcw
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {
                                    AR_STRINGS.weeklySchedule
                                      .restoreOccurrenceAction
                                  }
                                </span>
                              </button>
                            )}

                            {occ.source === 'added' && occ.exceptionId && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDeleteException(
                                    occ.exceptionId!,
                                    AR_STRINGS.weeklySchedule
                                      .occurrenceDeletedNotice,
                                  )
                                }
                                className="rga-btn-danger min-h-10 px-3 py-1.5 text-xs font-medium whitespace-nowrap rga-focus-ring"
                              >
                                {
                                  AR_STRINGS.weeklySchedule
                                    .deleteAddedOccurrenceAction
                                }
                              </button>
                            )}
                          </div>
                          </div>

                          {isEditing && editingOccurrence && (
                            <form
                              id={editFormId}
                              ref={inlineEditFormRef}
                              onSubmit={handleSaveModifyOccurrence}
                              onKeyDown={(event) => {
                                if (event.key === 'Escape') {
                                  setEditingOccurrence(null);
                                  setOccErrors([]);
                                }
                              }}
                              className="rga-card-featured p-4 space-y-4"
                            >
                              <h5 className="font-heading text-lg text-[var(--accent-brand)]">
                                {AR_STRINGS.weeklySchedule.modifyOccurrenceTitle(
                                  editingOccurrence.lessonTitle,
                                  editingOccurrence.originalDate,
                                )}
                              </h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-2 space-y-1.5">
                                  <label
                                    htmlFor="occ-override-date"
                                    className="block text-xs font-medium text-[var(--text-secondary)]"
                                  >
                                    {AR_STRINGS.weeklySchedule.overrideDateLabel}
                                  </label>
                                  <DateOnlyInput
                                    id="occ-override-date"
                                    inputRef={occOverrideDateInputRef}
                                    value={occOverrideDate}
                                    onChange={setOccOverrideDate}
                                    weekStartDay={weekStartDay}
                                    timeZone={timeZone}
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor="occ-time"
                                    className="block text-xs font-medium text-[var(--text-secondary)]"
                                  >
                                    {AR_STRINGS.weeklySchedule.timeLabel}
                                  </label>
                                  <input
                                    id="occ-time"
                                    type="time"
                                    value={occTime}
                                    onChange={(e) => setOccTime(e.target.value)}
                                    dir="ltr"
                                    lang="en"
                                    className="rga-input w-full min-h-11 px-3 py-2 text-sm tabular-nums text-left [unicode-bidi:isolate]"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor="occ-title"
                                    className="block text-xs font-medium text-[var(--text-secondary)]"
                                  >
                                    {AR_STRINGS.weeklySchedule.lessonTitleLabel}
                                  </label>
                                  <input
                                    id="occ-title"
                                    type="text"
                                    value={occLessonTitle}
                                    onChange={(e) =>
                                      setOccLessonTitle(e.target.value)
                                    }
                                    className="rga-input w-full min-h-11 px-3 py-2 text-sm"
                                  />
                                </div>
                                <div className="sm:col-span-2 space-y-1.5">
                                  <label
                                    htmlFor="occ-notes"
                                    className="block text-xs font-medium text-[var(--text-secondary)]"
                                  >
                                    {AR_STRINGS.weeklySchedule.notesLabel}
                                  </label>
                                  <input
                                    id="occ-notes"
                                    type="text"
                                    value={occNotes}
                                    onChange={(e) => setOccNotes(e.target.value)}
                                    className="rga-input w-full min-h-11 px-3 py-2 text-sm"
                                  />
                                </div>
                              </div>

                              {occErrors.length > 0 && (
                                <div
                                  role="alert"
                                  className="rga-surface-muted border-[var(--status-danger-border)] p-3 text-xs text-[var(--status-danger)] space-y-1"
                                >
                                  {occErrors.map((err) => (
                                    <p
                                      key={err}
                                      className="flex items-start gap-2"
                                    >
                                      <AlertCircle
                                        className="w-4 h-4 shrink-0 mt-0.5"
                                        aria-hidden="true"
                                      />
                                      <span>{err}</span>
                                    </p>
                                  ))}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="submit"
                                  className="rga-btn-primary min-h-10 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rga-focus-ring"
                                >
                                  {
                                    AR_STRINGS.weeklySchedule
                                      .saveOccurrenceEditButton
                                  }
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingOccurrence(null);
                                    setOccErrors([]);
                                  }}
                                  className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs whitespace-nowrap rga-focus-ring"
                                >
                                  {AR_STRINGS.common.cancel}
                                </button>
                              </div>
                            </form>
                          )}
                        </li>
                      );
                    })}

                    {day.cancelledOccurrences.map((cancelled) => {
                      const subjectName =
                        subjectMap.get(cancelled.subjectId)?.name ??
                        AR_STRINGS.common.notSpecified;
                      return (
                        <li
                          key={cancelled.exceptionId}
                          className="rga-surface-muted border-[var(--status-warning-border)] p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-through">
                              {subjectName} · {cancelled.lessonTitle}
                            </p>
                            <p className="text-xs font-medium text-[var(--status-warning)] inline-flex items-center gap-1.5">
                              <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{AR_STRINGS.weeklySchedule.cancelledMarker}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteException(
                                cancelled.exceptionId,
                                AR_STRINGS.weeklySchedule
                                  .occurrenceRestoredNotice,
                              )
                            }
                            className="rga-btn-secondary min-h-10 px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap rga-focus-ring"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {AR_STRINGS.weeklySchedule.restoreOccurrenceAction}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
