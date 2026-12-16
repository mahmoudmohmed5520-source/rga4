import {useEffect, useMemo, useRef, useState, type FormEvent, type RefObject} from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Plus,
  Save,
} from 'lucide-react';
import {DateOnlyInput} from '@/src/components/DateOnlyInput';
import type {LessonRecord, SubjectRecord, TaskRecord} from '@/src/db/database';
import type {StandardWeekdayIndex} from '@/src/domain/cairoCalendar';
import {TASK_TYPES, type TaskInput, type TaskType} from '@/src/domain/tasks';
import {AR_STRINGS} from '@/src/i18n/ar';

export interface TaskFormProps {
  subjects: readonly SubjectRecord[];
  lessons: readonly LessonRecord[];
  defaultDueDate: string;
  weekStartDay: StandardWeekdayIndex;
  timeZone: string;
  editingTask: TaskRecord | null;
  errors: readonly string[];
  notice: string | null;
  submitting: boolean;
  titleInputRef?: RefObject<HTMLInputElement | null>;
  onSubmit: (input: TaskInput) => Promise<boolean>;
  onCancelEdit: () => void;
  onClearFeedback: () => void;
}

function renderTaskTypeIcon(type: TaskType) {
  switch (type) {
    case 'task':
      return <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'homework':
      return <BookOpenCheck className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'exam':
      return <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
}

export function TaskForm({
  subjects,
  lessons,
  defaultDueDate,
  weekStartDay,
  timeZone,
  editingTask,
  errors,
  notice,
  submitting,
  titleInputRef,
  onSubmit,
  onCancelEdit,
  onClearFeedback,
}: TaskFormProps) {
  const internalTitleRef = useRef<HTMLInputElement | null>(null);
  const resolvedTitleRef = titleInputRef ?? internalTitleRef;
  const sectionRef = useRef<HTMLElement | null>(null);

  const [type, setType] = useState<TaskType>('task');
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [dueTime, setDueTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingTask) {
      setType(editingTask.type);
      setTitle(editingTask.title);
      setSubjectId(editingTask.subjectId ?? '');
      setLessonId(editingTask.lessonId ?? '');
      setDueDate(editingTask.dueDate ?? '');
      setDueTime(editingTask.dueTime ?? '');
      setEstimatedMinutes(
        editingTask.estimatedMinutes !== undefined
          ? String(editingTask.estimatedMinutes)
          : '',
      );
      setNotes(editingTask.notes ?? '');
      sectionRef.current?.scrollIntoView?.({block: 'nearest'});
      resolvedTitleRef.current?.focus?.();
    } else {
      setType('task');
      setTitle('');
      setSubjectId('');
      setLessonId('');
      setDueDate(defaultDueDate);
      setDueTime('');
      setEstimatedMinutes('');
      setNotes('');
    }
  }, [editingTask?.id, defaultDueDate, resolvedTitleRef]);

  const subjectLessons = useMemo(() => {
    if (!subjectId) return [];
    return lessons
      .filter((lesson) => lesson.subjectId === subjectId)
      .sort((a, b) => a.title.localeCompare(b.title, 'ar'));
  }, [lessons, subjectId]);

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    setLessonId('');
    onClearFeedback();
  };

  const handleDueDateChange = (nextDate: string) => {
    setDueDate(nextDate);
    if (nextDate.trim() === '') {
      setDueTime('');
    }
    onClearFeedback();
  };

  const handleFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedEstimate = estimatedMinutes.trim();
    const parsedEstimate =
      trimmedEstimate === '' ? undefined : Number(trimmedEstimate);

    const succeeded = await onSubmit({
      type,
      title,
      subjectId: subjectId || undefined,
      lessonId: lessonId || undefined,
      dueDate: dueDate.trim() || undefined,
      dueTime: dueTime || undefined,
      estimatedMinutes: parsedEstimate,
      notes: notes || undefined,
    });

    if (succeeded && !editingTask) {
      setTitle('');
      setDueTime('');
      setEstimatedMinutes('');
      setNotes('');
      setLessonId('');
    }
  };

  const isEditing = Boolean(editingTask);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="task-form-heading"
      className={`${isEditing ? 'rga-card-featured' : 'rga-card'} p-6 space-y-4`}
    >
      <h2 id="task-form-heading" className="text-lg text-[var(--text-primary)]">
        {isEditing ? AR_STRINGS.tasks.form.editTitle : AR_STRINGS.tasks.form.addTitle}
      </h2>

      <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            {AR_STRINGS.tasks.form.typeLabel}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {TASK_TYPES.map((candidate) => {
              const active = type === candidate;
              return (
                <button
                  key={candidate}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setType(candidate);
                    onClearFeedback();
                  }}
                  className={`min-h-11 px-3 py-2 rounded-2xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap rga-focus-ring ${
                    active
                      ? 'bg-[var(--bg-active-soft)] border-[var(--border-strong)] text-[var(--accent-brand)]'
                      : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {renderTaskTypeIcon(candidate)}
                  <span>{AR_STRINGS.tasks.types[candidate]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="task-title"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {AR_STRINGS.tasks.form.titleLabel}
          </label>
          <input
            ref={resolvedTitleRef}
            id="task-title"
            type="text"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              onClearFeedback();
            }}
            placeholder={AR_STRINGS.tasks.form.titlePlaceholder}
            className="rga-input w-full min-h-11 px-4 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="task-subject"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {AR_STRINGS.tasks.form.subjectLabel}
            </label>
            <select
              id="task-subject"
              value={subjectId}
              onChange={(event) => handleSubjectChange(event.target.value)}
              className="rga-input w-full min-h-11 px-4 py-2 text-sm"
            >
              <option value="">{AR_STRINGS.tasks.form.noSubjectOption}</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="task-lesson"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {AR_STRINGS.tasks.form.lessonLabel}
            </label>
            <select
              id="task-lesson"
              value={lessonId}
              disabled={!subjectId || subjectLessons.length === 0}
              onChange={(event) => {
                setLessonId(event.target.value);
                onClearFeedback();
              }}
              className="rga-input w-full min-h-11 px-4 py-2 text-sm disabled:opacity-50"
            >
              <option value="">{AR_STRINGS.tasks.form.noLessonOption}</option>
              {subjectLessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title}
                </option>
              ))}
            </select>
            {!subjectId ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {AR_STRINGS.tasks.form.selectSubjectFirstHint}
              </p>
            ) : subjectLessons.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {AR_STRINGS.tasks.form.noLessonsInSubjectHint}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="task-due-date"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {type === 'exam'
              ? AR_STRINGS.tasks.form.examDueDateLabel
              : AR_STRINGS.tasks.form.dueDateLabel}
          </label>
          <DateOnlyInput
            id="task-due-date"
            value={dueDate}
            allowClear={type !== 'exam'}
            onChange={handleDueDateChange}
            weekStartDay={weekStartDay}
            timeZone={timeZone}
          />
          <p className="text-xs text-[var(--text-secondary)]">
            {type === 'exam'
              ? AR_STRINGS.tasks.form.examDueDateRequiredHint
              : AR_STRINGS.tasks.form.dueDateOptionalHint}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="task-due-time"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {AR_STRINGS.tasks.form.dueTimeLabel}
            </label>
            <input
              id="task-due-time"
              type="time"
              value={dueTime}
              disabled={dueDate.trim() === ''}
              onChange={(event) => {
                setDueTime(event.target.value);
                onClearFeedback();
              }}
              dir="ltr"
              lang="en"
              className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums text-left [unicode-bidi:isolate] disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="task-estimated-minutes"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {AR_STRINGS.tasks.form.estimatedMinutesLabel}
            </label>
            <input
              id="task-estimated-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              step={1}
              dir="ltr"
              lang="en"
              value={estimatedMinutes}
              onChange={(event) => {
                setEstimatedMinutes(event.target.value);
                onClearFeedback();
              }}
              placeholder={AR_STRINGS.tasks.form.estimatedMinutesPlaceholder}
              className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums text-left [unicode-bidi:isolate]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="task-notes"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {AR_STRINGS.tasks.form.notesLabel}
          </label>
          <input
            id="task-notes"
            type="text"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              onClearFeedback();
            }}
            placeholder={AR_STRINGS.tasks.form.notesPlaceholder}
            className="rga-input w-full min-h-11 px-4 py-2 text-sm"
          />
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {AR_STRINGS.tasks.form.dateRuleHint}
        </p>

        {errors.length > 0 && (
          <div
            role="alert"
            className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs text-[var(--status-danger)] space-y-1.5"
          >
            {errors.map((err) => (
              <p key={err} className="flex items-start gap-2">
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{err}</span>
              </p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rga-btn-primary min-h-11 px-6 py-2 disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 rga-focus-ring"
          >
            {isEditing ? (
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {submitting
                ? AR_STRINGS.common.saving
                : isEditing
                  ? AR_STRINGS.tasks.form.saveButton
                  : AR_STRINGS.tasks.form.addButton}
            </span>
          </button>

          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="rga-btn-secondary min-h-11 px-4 py-2 text-sm whitespace-nowrap rga-focus-ring"
            >
              {AR_STRINGS.tasks.form.cancelEditButton}
            </button>
          )}
        </div>

        {notice && (
          <p
            role="status"
            className="text-xs font-medium text-[var(--status-success)] flex items-start gap-2"
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{notice}</span>
          </p>
        )}
      </form>
    </section>
  );
}
