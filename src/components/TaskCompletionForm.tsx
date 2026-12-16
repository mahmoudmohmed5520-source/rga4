import {useEffect, useRef, useState, type FormEvent} from 'react';
import {AlertCircle, CheckCircle2, Info} from 'lucide-react';
import {
  LESSON_STATUSES,
  type LessonRecord,
  type LessonStatus,
  type TaskRecord,
} from '@/src/db/database';
import type {PostCompletionInput} from '@/src/domain/tasks';
import {AR_STRINGS} from '@/src/i18n/ar';

export interface TaskCompletionFormProps {
  formId: string;
  task: TaskRecord;
  linkedLesson: LessonRecord | null;
  hasDeletedLesson?: boolean;
  errors: readonly string[];
  submitting: boolean;
  onSubmit: (input: PostCompletionInput) => Promise<void>;
  onCancel: () => void;
  onClearErrors: () => void;
}

interface BooleanQuestionRowProps {
  questionKey: string;
  label: string;
  value: boolean | undefined;
  onChange: (next: boolean | undefined) => void;
}

function BooleanQuestionRow({
  questionKey,
  label,
  value,
  onChange,
}: BooleanQuestionRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-[var(--border-subtle)] last:border-b-0">
      <span className="text-xs sm:text-sm text-[var(--text-primary)]">
        {label}
      </span>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          data-question={questionKey}
          data-answer="yes"
          aria-pressed={value === true}
          onClick={() => onChange(value === true ? undefined : true)}
          className={`min-h-9 px-3 py-1 rounded-2xl border text-xs font-semibold transition-colors whitespace-nowrap rga-focus-ring ${
            value === true
              ? 'bg-[var(--bg-active-soft)] border-[var(--border-strong)] text-[var(--accent-brand)]'
              : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {AR_STRINGS.tasks.followUp.yes}
        </button>
        <button
          type="button"
          data-question={questionKey}
          data-answer="no"
          aria-pressed={value === false}
          onClick={() => onChange(value === false ? undefined : false)}
          className={`min-h-9 px-3 py-1 rounded-2xl border text-xs font-semibold transition-colors whitespace-nowrap rga-focus-ring ${
            value === false
              ? 'bg-[var(--bg-active-soft)] border-[var(--border-strong)] text-[var(--accent-brand)]'
              : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {AR_STRINGS.tasks.followUp.no}
        </button>
      </div>
    </div>
  );
}

/**
 * نموذج المتابعة المختصر الذي يظهر مباشرةً داخل بطاقة المهمة عند الضغط على «إتمام».
 * يعرض حالات الدرس السبع (بالحالة الحالية للدرس دون ترقية تلقائية إلى «مكتمل ومتقن»)
 * وأسئلة المتابعة الستة والوقت الفعلي لحفظها في performanceLogs للتسجيل فقط.
 */
export function TaskCompletionForm({
  formId,
  task,
  linkedLesson,
  hasDeletedLesson = false,
  errors,
  submitting,
  onSubmit,
  onCancel,
  onClearErrors,
}: TaskCompletionFormProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const minutesInputRef = useRef<HTMLInputElement | null>(null);
  const hasEditedLessonStatusRef = useRef(false);
  const lastLinkedLessonIdRef = useRef<string | null>(linkedLesson?.id ?? null);

  const [actualMinutes, setActualMinutes] = useState('');
  const [lessonStatusAfter, setLessonStatusAfter] = useState<LessonStatus | ''>(
    linkedLesson ? linkedLesson.status : '',
  );
  const [understood, setUnderstood] = useState<boolean | undefined>(undefined);
  const [neededReexplanation, setNeededReexplanation] = useState<
    boolean | undefined
  >(undefined);
  const [wroteNotes, setWroteNotes] = useState<boolean | undefined>(undefined);
  const [solvedExercises, setSolvedExercises] = useState<boolean | undefined>(
    undefined,
  );
  const [unclearPoint, setUnclearPoint] = useState('');
  const [needsReview, setNeedsReview] = useState<boolean | undefined>(
    undefined,
  );

  useEffect(() => {
    formRef.current?.scrollIntoView?.({block: 'nearest'});
    minutesInputRef.current?.focus?.();
  }, [task.id]);

  useEffect(() => {
    const nextLessonId = linkedLesson?.id ?? null;
    if (nextLessonId !== lastLinkedLessonIdRef.current) {
      lastLinkedLessonIdRef.current = nextLessonId;
      hasEditedLessonStatusRef.current = false;
      setLessonStatusAfter(linkedLesson ? linkedLesson.status : '');
      return;
    }
    if (linkedLesson && !hasEditedLessonStatusRef.current) {
      setLessonStatusAfter(linkedLesson.status);
    }
  }, [linkedLesson?.id, linkedLesson?.status, task.id]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = actualMinutes.trim();
    const parsedMinutes = trimmed === '' ? Number.NaN : Number(trimmed);

    await onSubmit({
      actualMinutes: parsedMinutes,
      lessonStatusAfter: linkedLesson
        ? (lessonStatusAfter as LessonStatus)
        : undefined,
      understood,
      neededReexplanation,
      wroteNotes,
      solvedExercises,
      unclearPoint: unclearPoint.trim() || undefined,
      needsReview,
    });
  };

  return (
    <form
      id={formId}
      ref={formRef}
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onCancel();
        }
      }}
      className="rga-card-featured p-4 space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <h4 className="text-lg text-[var(--accent-brand)]">
          {AR_STRINGS.tasks.followUp.heading(task.title)}
        </h4>
        {linkedLesson && (
          <p className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5 leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-brand)]" aria-hidden="true" />
            <span>{AR_STRINGS.tasks.followUp.noAutoMasteryNote}</span>
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-minutes`}
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {AR_STRINGS.tasks.followUp.actualMinutesLabel}
          </label>
          <input
            ref={minutesInputRef}
            id={`${formId}-minutes`}
            data-field="actual-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            step={1}
            dir="ltr"
            lang="en"
            value={actualMinutes}
            onChange={(event) => {
              setActualMinutes(event.target.value);
              onClearErrors();
            }}
            placeholder={AR_STRINGS.tasks.followUp.actualMinutesPlaceholder}
            className="rga-input w-full min-h-11 px-3 py-2 text-sm tabular-nums text-left [unicode-bidi:isolate]"
          />
          <p className="text-xs text-[var(--text-secondary)]">
            {AR_STRINGS.tasks.followUp.actualMinutesHint(task.estimatedMinutes)}
          </p>
        </div>

        {linkedLesson ? (
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-lesson-status`}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {AR_STRINGS.tasks.followUp.lessonStatusLabel}
            </label>
            <select
              id={`${formId}-lesson-status`}
              data-field="lesson-status-after"
              value={lessonStatusAfter}
              onChange={(event) => {
                hasEditedLessonStatusRef.current = true;
                setLessonStatusAfter(event.target.value as LessonStatus);
                onClearErrors();
              }}
              className="rga-input w-full min-h-11 px-3 py-2 text-sm"
            >
              {LESSON_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
            <p className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.tasks.followUp.currentLessonStatusHint(
                linkedLesson.title,
                linkedLesson.status,
              )}
            </p>
          </div>
        ) : (
          <div
            data-field="no-linked-lesson-note"
            className="rga-surface-muted p-3 flex items-start gap-2 self-start sm:mt-6"
          >
            <Info
              className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-brand)]"
              aria-hidden="true"
            />
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {hasDeletedLesson
                ? AR_STRINGS.tasks.followUp.deletedLinkedLessonNote
                : AR_STRINGS.tasks.followUp.noLinkedLessonNote}
            </p>
          </div>
        )}
      </div>

      <fieldset className="rga-surface-muted p-4 space-y-2">
        <legend className="text-xs font-semibold text-[var(--text-secondary)] px-1">
          {AR_STRINGS.tasks.followUp.questionsLegend}
        </legend>

        <div className="space-y-0">
          <BooleanQuestionRow
            questionKey="understood"
            label={AR_STRINGS.tasks.followUp.questions.understood}
            value={understood}
            onChange={setUnderstood}
          />
          <BooleanQuestionRow
            questionKey="neededReexplanation"
            label={AR_STRINGS.tasks.followUp.questions.neededReexplanation}
            value={neededReexplanation}
            onChange={setNeededReexplanation}
          />
          <BooleanQuestionRow
            questionKey="wroteNotes"
            label={AR_STRINGS.tasks.followUp.questions.wroteNotes}
            value={wroteNotes}
            onChange={setWroteNotes}
          />
          <BooleanQuestionRow
            questionKey="solvedExercises"
            label={AR_STRINGS.tasks.followUp.questions.solvedExercises}
            value={solvedExercises}
            onChange={setSolvedExercises}
          />
          <BooleanQuestionRow
            questionKey="needsReview"
            label={AR_STRINGS.tasks.followUp.questions.needsReview}
            value={needsReview}
            onChange={setNeedsReview}
          />
        </div>

        <div className="pt-2 space-y-1.5">
          <label
            htmlFor={`${formId}-unclear`}
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {AR_STRINGS.tasks.followUp.questions.unclearPoint}
          </label>
          <input
            id={`${formId}-unclear`}
            data-field="unclear-point"
            type="text"
            value={unclearPoint}
            onChange={(event) => setUnclearPoint(event.target.value)}
            placeholder={
              AR_STRINGS.tasks.followUp.questions.unclearPointPlaceholder
            }
            className="rga-input w-full min-h-10 px-3 py-2 text-xs sm:text-sm"
          />
        </div>
      </fieldset>

      <p className="text-xs text-[var(--text-secondary)]">
        {AR_STRINGS.tasks.followUp.recordingOnlyHint}
      </p>

      {errors.length > 0 && (
        <div
          role="alert"
          className="rga-surface-muted border-[var(--status-danger-border)] p-3 text-xs text-[var(--status-danger)] space-y-1"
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

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rga-btn-primary min-h-10 px-4 py-2 disabled:opacity-50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap rga-focus-ring"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {submitting
              ? AR_STRINGS.common.saving
              : AR_STRINGS.tasks.followUp.confirmButton}
          </span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rga-btn-secondary min-h-10 px-4 py-2 text-xs sm:text-sm whitespace-nowrap rga-focus-ring"
        >
          {AR_STRINGS.common.cancel}
        </button>
      </div>
    </form>
  );
}
