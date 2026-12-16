import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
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

function renderTaskMetaLine(item: RankedPriorityTask) {
  const dueDate =
    item.task.dueDate && isValidDateOnly(item.task.dueDate)
      ? item.task.dueDate
      : null;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
      <span className="font-semibold text-[var(--accent-brand)]">
        {AR_STRINGS.tasks.types[item.task.type]}
      </span>
      {item.subjectName && (
        <>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--text-primary)] font-medium">
            {item.subjectName}
          </span>
        </>
      )}
      {dueDate && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {formatArabicDate(dueDate)}{' '}
            <span className="font-mono" dir="ltr">
              ({dueDate})
            </span>
          </span>
        </>
      )}
      {item.task.dueTime && (
        <>
          <span aria-hidden="true">·</span>
          <span dir="ltr">{item.task.dueTime}</span>
        </>
      )}
    </div>
  );
}

export function PriorityFocusCard({
  plan,
  notice,
  onSwapToNext,
  onRestoreSuggested,
}: PriorityFocusCardProps) {
  const {currentTask, nextTask, isManuallySwapped, backlog} = plan;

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
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  {AR_STRINGS.planning.nextLabel}
                </span>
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
                <div className="space-y-1.5">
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

      {notice && (
        <p
          role="status"
          className="text-xs font-medium text-[var(--status-success)] inline-flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </p>
      )}
    </section>
  );
}
