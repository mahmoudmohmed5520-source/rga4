import type {ReactNode} from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpenCheck,
  Calendar,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Info,
  RotateCcw,
  Target,
} from 'lucide-react';
import {
  formatArabicDate,
  isValidDateOnly,
} from '@/src/domain/cairoCalendar';
import {
  type BacklogLevel,
  type PriorityPlanResult,
  type RankedPriorityTask,
} from '@/src/domain/planning';
import {URGENT_EXAM_DAYS_THRESHOLD} from '@/src/domain/planningConfig';
import {AR_STRINGS} from '@/src/i18n/ar';

interface PriorityFocusCardProps {
  plan: PriorityPlanResult;
  notice: string | null;
  onSwapToNext: () => void;
  onRestoreSuggested: () => void;
}

function renderBacklogIndicator(level: BacklogLevel, label: string, detail: string) {
  const toneClass =
    level === 'attention'
      ? 'text-[var(--status-danger)]'
      : level === 'mild'
        ? 'text-[var(--status-warning)]'
        : 'text-[var(--status-success)]';
  const Icon =
    level === 'attention'
      ? AlertTriangle
      : level === 'mild'
        ? Clock
        : CheckCircle2;

  return (
    <div
      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
      data-backlog-level={level}
    >
      <span className={`inline-flex items-center gap-1 font-semibold ${toneClass}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
      {detail && (
        <>
          <span className="text-[var(--text-secondary)]" aria-hidden="true">
            ·
          </span>
          <span className="text-[var(--text-secondary)] tabular-nums">
            {detail}
          </span>
        </>
      )}
    </div>
  );
}

function renderTaskIdentityRow(item: RankedPriorityTask) {
  const {type} = item.task;
  const TypeIcon =
    type === 'exam'
      ? GraduationCap
      : type === 'homework'
        ? BookOpenCheck
        : ClipboardList;
  const typeClass =
    type === 'exam'
      ? 'text-[var(--status-danger)] border-[var(--status-danger-border)]'
      : type === 'homework'
        ? 'text-[var(--accent-brand)] border-[var(--border-strong)]'
        : 'text-[var(--text-primary)] border-[var(--border-subtle)]';

  const days = item.isUndated ? null : item.daysUntilDue;
  const remainingLabel = AR_STRINGS.planning.remainingTimeLabel(days);

  let RemainingIcon = Calendar;
  let remainingClass = 'text-[var(--text-secondary)] font-medium';
  if (days === null) {
    RemainingIcon = CalendarOff;
    remainingClass = 'text-[var(--text-secondary)] font-medium';
  } else if (days < 0) {
    RemainingIcon = AlertTriangle;
    remainingClass = 'text-[var(--status-danger)] font-semibold';
  } else if (days <= URGENT_EXAM_DAYS_THRESHOLD) {
    RemainingIcon = type === 'exam' ? AlertTriangle : Clock;
    remainingClass =
      type === 'exam'
        ? 'text-[var(--status-danger)] font-semibold'
        : 'text-[var(--status-warning)] font-semibold';
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span
        data-priority-task-type={type}
        className={`inline-flex items-center gap-1.5 rounded-lg border bg-[var(--bg-card)] px-2 py-0.5 font-semibold ${typeClass}`}
      >
        <TypeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.types[type]}</span>
      </span>
      <span
        data-priority-remaining-time={days === null ? 'undated' : String(days)}
        className={`inline-flex items-center gap-1 tabular-nums ${remainingClass}`}
      >
        <RemainingIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{remainingLabel}</span>
      </span>
    </div>
  );
}

function renderTaskMetaLine(item: RankedPriorityTask) {
  const dueDate =
    item.task.dueDate && isValidDateOnly(item.task.dueDate)
      ? item.task.dueDate
      : null;

  const parts: Array<{key: string; node: ReactNode}> = [];

  if (item.subjectName) {
    parts.push({
      key: 'subject',
      node: (
        <span className="text-[var(--text-primary)] font-medium">
          {item.subjectName}
        </span>
      ),
    });
  }

  if (dueDate) {
    parts.push({
      key: 'date',
      node: (
        <span>
          {formatArabicDate(dueDate)}{' '}
          <span className="font-mono" dir="ltr">
            ({dueDate})
          </span>
        </span>
      ),
    });
  }

  if (item.task.dueTime) {
    parts.push({
      key: 'time',
      node: <span dir="ltr">{item.task.dueTime}</span>,
    });
  }

  if (parts.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
      {parts.map((part, index) => (
        <span key={part.key} className="inline-flex items-center gap-2">
          {index > 0 && <span aria-hidden="true">·</span>}
          {part.node}
        </span>
      ))}
    </div>
  );
}

export function PriorityFocusCard({
  plan,
  notice,
  onSwapToNext,
  onRestoreSuggested,
}: PriorityFocusCardProps) {
  const {currentTask, nextTask, isManuallySwapped, swapWarning, backlog} = plan;

  return (
    <section
      aria-labelledby="priority-focus-heading"
      data-section="priority-focus"
      className="rga-card p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <h3
            id="priority-focus-heading"
            className="text-xl text-[var(--text-primary)] inline-flex items-center gap-2"
          >
            <Target
              className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <span>{AR_STRINGS.planning.cardHeading}</span>
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {AR_STRINGS.planning.cardSubtitle}
          </p>
        </div>
        {renderBacklogIndicator(backlog.level, backlog.label, backlog.detail)}
      </div>

      {!currentTask ? (
        <div className="rga-surface-muted p-4 space-y-1">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {AR_STRINGS.planning.emptyTitle}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {AR_STRINGS.planning.emptySubtitle}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          <div
            data-priority-slot="current"
            data-priority-task-id={currentTask.task.id}
            className="md:col-span-7 rga-surface-muted border border-[var(--border-strong)] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-[var(--accent-brand)]">
                  {AR_STRINGS.planning.currentLabel}
                </span>
                {currentTask.isUrgentExam && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-danger)]">
                    <AlertTriangle
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{AR_STRINGS.planning.urgentExamBadge}</span>
                  </span>
                )}
                {isManuallySwapped && (
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                    <ArrowLeftRight
                      className="w-3.5 h-3.5 shrink-0 text-[var(--accent-brand)]"
                      aria-hidden="true"
                    />
                    <span>{AR_STRINGS.planning.manualSwapBadge}</span>
                  </span>
                )}
              </div>
              <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                {AR_STRINGS.planning.scoreBadge(
                  currentTask.score,
                  currentTask.maxScore,
                )}
              </span>
            </div>

            {renderTaskIdentityRow(currentTask)}

            <div className="space-y-1">
              <h4 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {currentTask.task.title}
              </h4>
              <p
                data-priority-reason="current"
                className="text-sm text-[var(--text-secondary)]"
              >
                {currentTask.reason}
              </p>
            </div>

            {renderTaskMetaLine(currentTask)}

            {currentTask.blockedByPrerequisiteTitles.length > 0 && (
              <p className="text-xs text-[var(--status-warning)] inline-flex items-start gap-1.5 pt-1">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {AR_STRINGS.planning.prerequisiteBlockedNote(
                    currentTask.blockedByPrerequisiteTitles[0],
                  )}
                </span>
              </p>
            )}
          </div>

          <div
            data-priority-slot="next"
            data-priority-task-id={nextTask?.task.id ?? ''}
            className="md:col-span-5 rga-surface-muted p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    {AR_STRINGS.planning.nextLabel}
                  </span>
                  {nextTask?.isUrgentExam && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-danger)]">
                      <AlertTriangle
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{AR_STRINGS.planning.urgentExamBadge}</span>
                    </span>
                  )}
                </div>
                {nextTask && (
                  <span className="text-[var(--text-secondary)] tabular-nums">
                    {AR_STRINGS.planning.scoreBadge(
                      nextTask.score,
                      nextTask.maxScore,
                    )}
                  </span>
                )}
              </div>

              {nextTask ? (
                <div className="space-y-2">
                  {renderTaskIdentityRow(nextTask)}
                  <h4 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                    {nextTask.task.title}
                  </h4>
                  {renderTaskMetaLine(nextTask)}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  {AR_STRINGS.planning.noNextTask}
                </p>
              )}
            </div>

            {nextTask && (
              <div>
                {!isManuallySwapped ? (
                  <button
                    type="button"
                    onClick={onSwapToNext}
                    className="rga-btn-secondary min-h-11 px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 w-full sm:w-auto rga-focus-ring"
                  >
                    <ArrowLeftRight
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{AR_STRINGS.planning.swapToNextButton}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onRestoreSuggested}
                    className="rga-btn-secondary min-h-11 px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 w-full sm:w-auto rga-focus-ring"
                  >
                    <RotateCcw
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{AR_STRINGS.planning.restoreSuggestedButton}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {(swapWarning || notice) && (
        <div className="space-y-2.5">
          {swapWarning && (
            <div
              role="alert"
              data-priority-swap-warning={swapWarning.reason}
              className="rga-surface-muted border-[var(--status-warning-border)] p-4 text-xs sm:text-sm font-medium text-[var(--status-warning)] flex items-start gap-2.5 leading-relaxed"
            >
              <AlertTriangle
                className="w-4 h-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{swapWarning.message}</span>
            </div>
          )}
          {notice && (
            <p
              role="status"
              data-priority-notice="true"
              className="text-xs font-medium text-[var(--status-success)] inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
