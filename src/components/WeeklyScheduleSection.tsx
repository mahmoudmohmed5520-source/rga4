import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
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
  shiftScheduleWeekAnchor,
  type ClassExceptionRecord,
  type RecurringClassRecord,
  type ScheduledClassOccurrence,
} from '@/src/domain/weeklySchedule';
import {AR_STRINGS} from '@/src/i18n/ar';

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
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
      }),
    [anchorDate, recurringClasses, exceptions, weekStartDay],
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

    const result = editingRecurringId
      ? await updateRecurringClass(editingRecurringId, payload)
      : await createRecurringClass(payload);

    if (!result.ok) {
      setRecErrors(result.errors);
      return;
    }

    resetRecurringForm();
    setRecNotice(AR_STRINGS.weeklySchedule.recurringSavedNotice);
    await refreshSchedule(false);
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
    const result = await deleteRecurringClassCascade(id);
    if (!result.ok) {
      setRecErrors(result.errors);
      return;
    }
    setConfirmDeleteRecId(null);
    if (editingRecurringId === id) {
      resetRecurringForm();
    }
    setRecNotice(AR_STRINGS.weeklySchedule.recurringDeletedNotice);
    await refreshSchedule(false);
  };

  const handleSubmitOneOff = async (event: FormEvent) => {
    event.preventDefault();
    setOneOffErrors([]);
    setOneOffNotice(null);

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

    setOneOffLessonTitle('');
    setOneOffTime('');
    setOneOffTeacher('');
    setOneOffNotes('');
    setOneOffNotice(AR_STRINGS.weeklySchedule.oneOffAddedNotice);
    await refreshSchedule(false);
  };

  const handleCancelOccurrence = async (occ: ScheduledClassOccurrence) => {
    if (!occ.recurringClassId) return;
    setWeekNotice(null);
    const result = await upsertClassException({
      type: 'cancelled',
      recurringClassId: occ.recurringClassId,
      originalDate: occ.originalDate,
    });
    if (result.ok) {
      if (editingOccurrence?.occurrenceKey === occ.occurrenceKey) {
        setEditingOccurrence(null);
      }
      setWeekNotice(AR_STRINGS.weeklySchedule.occurrenceCancelledNotice);
      await refreshSchedule(false);
    }
  };

  const handleStartModifyOccurrence = (occ: ScheduledClassOccurrence) => {
    setEditingOccurrence(occ);
    setOccOverrideDate(occ.date);
    setOccLessonTitle(occ.lessonTitle);
    setOccTime(occ.time ?? '');
    setOccNotes(occ.notes ?? '');
    setOccErrors([]);
    setWeekNotice(null);
  };

  const handleSaveModifyOccurrence = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingOccurrence?.recurringClassId) return;
    setOccErrors([]);
    setWeekNotice(null);

    const result = await upsertClassException({
      type: 'modified',
      recurringClassId: editingOccurrence.recurringClassId,
      originalDate: editingOccurrence.originalDate,
      overrideDate:
        occOverrideDate && occOverrideDate !== editingOccurrence.originalDate
          ? occOverrideDate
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

    setEditingOccurrence(null);
    setWeekNotice(AR_STRINGS.weeklySchedule.occurrenceModifiedNotice);
    await refreshSchedule(false);
  };

  const handleDeleteException = async (
    exceptionId: string,
    noticeText: string,
  ) => {
    setWeekNotice(null);
    const result = await deleteClassException(exceptionId);
    if (result.ok) {
      setWeekNotice(noticeText);
      await refreshSchedule(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800/80 bg-[#121824] p-6 text-sm text-slate-300">
        {AR_STRINGS.weeklySchedule.pageLoading}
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
      <section className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <CalendarClock
            className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-100">
              {AR_STRINGS.weeklySchedule.sectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {AR_STRINGS.weeklySchedule.sectionSubtitle}
            </p>
            <p className="text-xs text-slate-300 tabular-nums pt-1">
              {AR_STRINGS.weeklySchedule.settingsBannerLabel(
                timeZone,
                weekStartDayName,
              )}
            </p>
            {hasMissingDbSettings && (
              <p className="text-xs text-amber-300">
                {AR_STRINGS.weeklySchedule.settingsMissingWarning}
              </p>
            )}
          </div>
        </div>
      </section>

      {subjects.length === 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-sm text-amber-200">
          {AR_STRINGS.weeklySchedule.noSubjectsWarning}
        </div>
      )}

      {/* نماذج إضافة درس متكرر ودرس استثنائي + قائمة القواعد المتكررة */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* نموذج الدرس المتكرر */}
          <section className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">
              {editingRecurringId
                ? AR_STRINGS.weeklySchedule.recurringFormEditTitle
                : AR_STRINGS.weeklySchedule.recurringFormAddTitle}
            </h3>

            <form onSubmit={handleSubmitRecurring} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="rec-subject"
                  className="block text-xs font-medium text-slate-300"
                >
                  {AR_STRINGS.weeklySchedule.subjectLabel}
                </label>
                <select
                  id="rec-subject"
                  value={recSubjectId}
                  onChange={(e) => setRecSubjectId(e.target.value)}
                  disabled={subjects.length === 0}
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400"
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

              <div className="space-y-1.5">
                <label
                  htmlFor="rec-title"
                  className="block text-xs font-medium text-slate-300"
                >
                  {AR_STRINGS.weeklySchedule.lessonTitleLabel}
                </label>
                <input
                  id="rec-title"
                  type="text"
                  value={recLessonTitle}
                  onChange={(e) => setRecLessonTitle(e.target.value)}
                  placeholder={AR_STRINGS.weeklySchedule.lessonTitlePlaceholder}
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="rec-teacher"
                    className="block text-xs font-medium text-slate-300"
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
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rec-time"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.timeLabel}
                  </label>
                  <input
                    id="rec-time"
                    type="time"
                    value={recTime}
                    onChange={(e) => setRecTime(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">
                  {AR_STRINGS.weeklySchedule.daysOfWeekLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {orderedDays.map((dayMeta) => {
                    const active = recDays.includes(dayMeta.standardDay);
                    return (
                      <button
                        key={dayMeta.standardDay}
                        type="button"
                        onClick={() => toggleRecurringDay(dayMeta.standardDay)}
                        aria-pressed={active}
                        className={`min-h-9 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                          active
                            ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                            : 'border-slate-700 bg-[#0B0F17] text-slate-300 hover:bg-slate-800/70'
                        }`}
                      >
                        {dayMeta.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="rec-notes"
                  className="block text-xs font-medium text-slate-300"
                >
                  {AR_STRINGS.weeklySchedule.notesLabel}
                </label>
                <input
                  id="rec-notes"
                  type="text"
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
                  placeholder={AR_STRINGS.weeklySchedule.notesPlaceholder}
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>

              <p className="text-xs text-slate-400">
                {AR_STRINGS.weeklySchedule.timeHint}
              </p>

              {recErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 space-y-1"
                >
                  {recErrors.map((err) => (
                    <p key={err}>{err}</p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={subjects.length === 0}
                  className="min-h-10 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {editingRecurringId
                    ? AR_STRINGS.weeklySchedule.saveRecurringButton
                    : AR_STRINGS.weeklySchedule.addRecurringButton}
                </button>

                {editingRecurringId && (
                  <button
                    type="button"
                    onClick={resetRecurringForm}
                    className="min-h-10 px-3 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800/70 text-sm whitespace-nowrap"
                  >
                    {AR_STRINGS.common.cancel}
                  </button>
                )}

                {recNotice && (
                  <span className="text-xs text-emerald-300">{recNotice}</span>
                )}
              </div>
            </form>

            {/* قائمة قواعد التكرار المسجلة */}
            <div className="pt-4 border-t border-slate-800/80 space-y-3">
              <h4 className="text-sm font-semibold text-slate-200">
                {AR_STRINGS.weeklySchedule.recurringListTitle}
              </h4>
              {recurringClasses.length === 0 ? (
                <p className="text-xs sm:text-sm text-slate-400">
                  {AR_STRINGS.weeklySchedule.recurringListEmpty}
                </p>
              ) : (
                <ul className="divide-y divide-slate-800/70">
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
                      <li key={item.id} className="py-2.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-medium text-slate-100">
                              {subjectName} · {item.lessonTitle}
                            </p>
                            <p className="text-xs text-slate-400 tabular-nums">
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
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteRecId(
                                  isDeleting ? null : item.id,
                                )
                              }
                              aria-label={`${AR_STRINGS.common.delete} ${item.lessonTitle}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {isDeleting && (
                          <div className="pt-2 border-t border-rose-500/30 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-rose-200">
                              {AR_STRINGS.weeklySchedule.recurringDeleteWarning(
                                item.lessonTitle,
                              )}
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleConfirmDeleteRecurring(item.id)
                                }
                                className="min-h-8 px-3 py-1 rounded-md bg-rose-500/20 text-rose-200 text-xs font-semibold whitespace-nowrap"
                              >
                                {AR_STRINGS.common.confirmDelete}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRecId(null)}
                                className="min-h-8 px-3 py-1 rounded-md border border-slate-700 text-slate-300 text-xs whitespace-nowrap"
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
          <section className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">
              {AR_STRINGS.weeklySchedule.addOneOffTitle}
            </h3>

            <form onSubmit={handleSubmitOneOff} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="oneoff-subject"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.subjectLabel}
                  </label>
                  <select
                    id="oneoff-subject"
                    value={oneOffSubjectId}
                    onChange={(e) => setOneOffSubjectId(e.target.value)}
                    disabled={subjects.length === 0}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400"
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

                <div className="space-y-1.5">
                  <label
                    htmlFor="oneoff-title"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.lessonTitleLabel}
                  </label>
                  <input
                    id="oneoff-title"
                    type="text"
                    value={oneOffLessonTitle}
                    onChange={(e) => setOneOffLessonTitle(e.target.value)}
                    placeholder={AR_STRINGS.weeklySchedule.lessonTitlePlaceholder}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="oneoff-date"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.oneOffDateLabel}
                  </label>
                  <input
                    id="oneoff-date"
                    type="date"
                    value={oneOffDate}
                    onChange={(e) => setOneOffDate(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="oneoff-time"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.timeLabel}
                  </label>
                  <input
                    id="oneoff-time"
                    type="time"
                    value={oneOffTime}
                    onChange={(e) => setOneOffTime(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="oneoff-teacher"
                    className="block text-xs font-medium text-slate-300"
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
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="oneoff-notes"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.notesLabel}
                  </label>
                  <input
                    id="oneoff-notes"
                    type="text"
                    value={oneOffNotes}
                    onChange={(e) => setOneOffNotes(e.target.value)}
                    placeholder={AR_STRINGS.weeklySchedule.notesPlaceholder}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>
              </div>

              {oneOffErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 space-y-1"
                >
                  {oneOffErrors.map((err) => (
                    <p key={err}>{err}</p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={subjects.length === 0}
                  className="min-h-10 px-4 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 disabled:opacity-50 text-slate-100 text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {AR_STRINGS.weeklySchedule.addOneOffButton}
                </button>
                {oneOffNotice && (
                  <span className="text-xs text-emerald-300">
                    {oneOffNotice}
                  </span>
                )}
              </div>
            </form>
          </section>
        </div>

        {/* عمود عرض الأسبوع والاستثناءات */}
        <section className="lg:col-span-7 rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-semibold text-slate-100">
                {AR_STRINGS.weeklySchedule.weekViewTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
                {formattedWeekRange}
              </p>
              <p className="text-xs text-slate-400 font-mono tabular-nums" dir="ltr">
                {AR_STRINGS.weeklySchedule.weekRangeSummary(
                  weekSchedule.weekRange.start,
                  weekSchedule.weekRange.end,
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setAnchorDate((prev) => shiftScheduleWeekAnchor(prev, -1))
                }
                className="min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                {AR_STRINGS.weeklySchedule.prevWeekButton}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnchorDate(getCairoTodayDateOnly(new Date(), timeZone))
                }
                className="min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-xs font-medium whitespace-nowrap"
              >
                {AR_STRINGS.weeklySchedule.currentWeekButton}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnchorDate((prev) => shiftScheduleWeekAnchor(prev, 1))
                }
                className="min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
              >
                {AR_STRINGS.weeklySchedule.nextWeekButton}
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {weekNotice && (
            <p className="text-xs sm:text-sm text-emerald-300">{weekNotice}</p>
          )}

          {editingOccurrence && (
            <form
              onSubmit={handleSaveModifyOccurrence}
              className="rounded-lg border border-emerald-500/35 bg-[#0B0F17] p-4 space-y-3"
            >
              <h4 className="text-sm font-semibold text-emerald-200">
                {AR_STRINGS.weeklySchedule.modifyOccurrenceTitle(
                  editingOccurrence.lessonTitle,
                  editingOccurrence.originalDate,
                )}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="occ-override-date"
                    className="block text-xs text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.overrideDateLabel}
                  </label>
                  <input
                    id="occ-override-date"
                    type="date"
                    value={occOverrideDate}
                    onChange={(e) => setOccOverrideDate(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#121824] text-sm text-slate-100 tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="occ-time"
                    className="block text-xs text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.timeLabel}
                  </label>
                  <input
                    id="occ-time"
                    type="time"
                    value={occTime}
                    onChange={(e) => setOccTime(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#121824] text-sm text-slate-100 tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="occ-title"
                    className="block text-xs text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.lessonTitleLabel}
                  </label>
                  <input
                    id="occ-title"
                    type="text"
                    value={occLessonTitle}
                    onChange={(e) => setOccLessonTitle(e.target.value)}
                    className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#121824] text-sm text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="occ-notes"
                    className="block text-xs text-slate-300"
                  >
                    {AR_STRINGS.weeklySchedule.notesLabel}
                  </label>
                  <input
                    id="occ-notes"
                    type="text"
                    value={occNotes}
                    onChange={(e) => setOccNotes(e.target.value)}
                    className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#121824] text-sm text-slate-100"
                  />
                </div>
              </div>

              {occErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-200 space-y-1"
                >
                  {occErrors.map((err) => (
                    <p key={err}>{err}</p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="min-h-9 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
                >
                  {AR_STRINGS.weeklySchedule.saveOccurrenceEditButton}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingOccurrence(null)}
                  className="min-h-9 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 text-xs whitespace-nowrap"
                >
                  {AR_STRINGS.common.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-800/80">
            {weekSchedule.days.map((day) => (
              <div key={day.date} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-100">
                    {day.dayMeta.name} · {formatArabicShortDate(day.date)}
                  </h4>
                  <span
                    className="text-xs font-mono text-slate-400 tabular-nums"
                    dir="ltr"
                  >
                    {day.date}
                  </span>
                </div>

                {day.occurrences.length === 0 &&
                day.cancelledOccurrences.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {AR_STRINGS.weeklySchedule.dayEmptyLabel}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {day.occurrences.map((occ) => {
                      const subjectName =
                        subjectMap.get(occ.subjectId)?.name ??
                        AR_STRINGS.common.notSpecified;
                      const sourceLabel =
                        AR_STRINGS.weeklySchedule.sourceLabels[occ.source];

                      return (
                        <li
                          key={occ.occurrenceKey}
                          className="rounded-lg border border-slate-800/80 bg-[#0B0F17] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-medium text-slate-100">
                              {subjectName} · {occ.lessonTitle}
                            </p>
                            <p className="text-xs text-slate-400 tabular-nums">
                              {occ.time ??
                                AR_STRINGS.weeklySchedule.fullDayLabel}{' '}
                              · {sourceLabel}
                              {occ.teacherName ? ` · ${occ.teacherName}` : ''}
                            </p>
                            {occ.notes && (
                              <p className="text-xs text-slate-500">
                                {occ.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {occ.source !== 'added' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStartModifyOccurrence(occ)
                                  }
                                  className="min-h-8 px-2.5 py-1 rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs whitespace-nowrap"
                                >
                                  {
                                    AR_STRINGS.weeklySchedule
                                      .editOccurrenceAction
                                  }
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCancelOccurrence(occ)
                                  }
                                  className="min-h-8 px-2.5 py-1 rounded-md border border-rose-500/35 text-rose-200 hover:bg-rose-500/10 text-xs whitespace-nowrap"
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
                                className="min-h-8 px-2.5 py-1 rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <RotateCcw
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                {
                                  AR_STRINGS.weeklySchedule
                                    .restoreOccurrenceAction
                                }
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
                                className="min-h-8 px-2.5 py-1 rounded-md border border-rose-500/35 text-rose-200 hover:bg-rose-500/10 text-xs whitespace-nowrap"
                              >
                                {
                                  AR_STRINGS.weeklySchedule
                                    .deleteAddedOccurrenceAction
                                }
                              </button>
                            )}
                          </div>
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
                          className="rounded-lg border border-slate-800/60 bg-[#0B0F17]/60 p-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <p className="text-xs sm:text-sm text-slate-400 line-through">
                              {subjectName} · {cancelled.lessonTitle}
                            </p>
                            <p className="text-xs text-amber-300/90">
                              {AR_STRINGS.weeklySchedule.cancelledMarker}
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
                            className="min-h-8 px-2.5 py-1 rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            {AR_STRINGS.weeklySchedule.restoreOccurrenceAction}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
