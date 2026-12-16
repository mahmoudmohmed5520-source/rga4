import {useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  GraduationCap,
  Info,
  X,
} from 'lucide-react';
import {
  formatArabicDate,
  formatArabicShortDate,
  getEgyptianDayName,
  type DateOnlyString,
} from '@/src/domain/cairoCalendar';
import {
  type OverdueExamAlert,
  type RescheduleMove,
  type ReschedulePlanResult,
} from '@/src/domain/reschedule';
import {AR_STRINGS} from '@/src/i18n/ar';

interface RescheduleProposalCardProps {
  plan: ReschedulePlanResult;
  today: DateOnlyString;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onDismissForToday: () => void;
}

function formatDateReadable(
  date: DateOnlyString,
  today: DateOnlyString,
): string {
  const base = `${getEgyptianDayName(date)} ${formatArabicShortDate(date)}`;
  return date === today ? `${AR_STRINGS.common.today} (${base})` : base;
}

function renderExplanationList(plan: ReschedulePlanResult) {
  const {explanationLabels, explanationHeading} = AR_STRINGS.reschedule;
  const {explanation} = plan;
  const rows: Array<{
    key: keyof typeof explanationLabels;
    label: string;
    value: string;
  }> = [
    {key: 'problem', label: explanationLabels.problem, value: explanation.problem},
    {
      key: 'proposedChange',
      label: explanationLabels.proposedChange,
      value: explanation.proposedChange,
    },
    {key: 'reason', label: explanationLabels.reason, value: explanation.reason},
    {
      key: 'affectedTasks',
      label: explanationLabels.affectedTasks,
      value: explanation.affectedTasks,
    },
    {
      key: 'weeklyImpact',
      label: explanationLabels.weeklyImpact,
      value: explanation.weeklyImpact,
    },
  ];

  return (
    <div
      id="reschedule-explanation-details"
      className="rga-surface-muted p-4 space-y-3"
    >
      <h4 className="text-sm font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
        <Info
          className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
          aria-hidden="true"
        />
        <span>{explanationHeading}</span>
      </h4>
      <dl className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
        {rows.map((row) => (
          <div
            key={row.key}
            data-reschedule-explanation={row.key}
            className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 pt-2 first:pt-0 border-t first:border-t-0 border-[var(--border-subtle)]"
          >
            <dt className="sm:col-span-3 font-semibold text-[var(--text-primary)]">
              {row.label}
            </dt>
            <dd className="sm:col-span-9 text-[var(--text-secondary)]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function renderMoveItem(move: RescheduleMove, today: DateOnlyString) {
  const {badges, moveFromLabel, moveToLabel} = AR_STRINGS.reschedule;
  const TypeIcon = move.type === 'homework' ? BookOpenCheck : ClipboardList;

  return (
    <li
      key={move.taskId}
      data-reschedule-move={move.taskId}
      data-reschedule-to={move.toDate}
      className="rga-surface-muted p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
            <TypeIcon
              className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <span>{AR_STRINGS.tasks.types[move.type]}</span>
          </span>
          <span className="text-sm font-bold text-[var(--text-primary)]">
            {move.title}
          </span>
          {move.subjectName && (
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              ({move.subjectName})
            </span>
          )}
        </div>
        <span className="text-xs text-[var(--text-secondary)] tabular-nums inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {move.usedDefaultDuration
              ? badges.defaultDuration(move.estimatedMinutes)
              : badges.estimatedDuration(move.estimatedMinutes)}
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm tabular-nums">
        <span className="text-[var(--text-secondary)]">
          <strong className="font-semibold text-[var(--text-primary)]">
            {moveFromLabel}
          </strong>{' '}
          {formatDateReadable(move.fromDate, today)}{' '}
          <span className="font-mono text-xs" dir="ltr">
            ({move.fromDate})
          </span>
        </span>
        <ArrowLeft
          className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
          aria-hidden="true"
        />
        <span className="text-[var(--text-primary)] font-semibold">
          <span>{moveToLabel}</span>{' '}
          {formatDateReadable(move.toDate, today)}{' '}
          <span className="font-mono text-xs font-normal" dir="ltr">
            ({move.toDate})
          </span>
        </span>
      </div>

      {(move.isNextWeek ||
        move.clearedPreviousTime ||
        move.exceedsDailyCapacity ||
        move.relaxedSameSubjectCap) && (
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          {move.isNextWeek && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-2 py-0.5 font-semibold text-[var(--accent-brand)]">
              <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{badges.nextWeek}</span>
            </span>
          )}
          {move.clearedPreviousTime && move.previousTime && (
            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{badges.clearedTime(move.previousTime)}</span>
            </span>
          )}
          {move.exceedsDailyCapacity && (
            <span className="inline-flex items-center gap-1 font-medium text-[var(--status-warning)]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{badges.exceedsCapacity}</span>
            </span>
          )}
          {move.relaxedSameSubjectCap && (
            <span className="inline-flex items-center gap-1 font-medium text-[var(--status-warning)]">
              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{badges.relaxedSubjectCap}</span>
            </span>
          )}
        </div>
      )}
    </li>
  );
}

function renderOverdueExamsBlock(exams: readonly OverdueExamAlert[]) {
  if (exams.length === 0) return null;
  const {overdueExams} = AR_STRINGS.reschedule;

  return (
    <div
      role="alert"
      data-reschedule-overdue-exams="true"
      className="rga-surface-muted border-[var(--status-danger-border)] p-4 space-y-3"
    >
      <div className="flex items-start gap-2 text-[var(--status-danger)]">
        <AlertTriangle
          className="w-4 h-4 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h4 className="text-sm font-bold">{overdueExams.heading}</h4>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {overdueExams.description}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {exams.map((exam) => (
          <li
            key={exam.taskId}
            data-reschedule-overdue-exam={exam.taskId}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs sm:text-sm"
          >
            <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <GraduationCap
                className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                aria-hidden="true"
              />
              <span>{exam.title}</span>
              {exam.subjectName && (
                <span className="text-xs font-normal text-[var(--text-secondary)]">
                  ({exam.subjectName})
                </span>
              )}
            </span>
            <span className="text-xs text-[var(--status-danger)] font-medium tabular-nums">
              {overdueExams.dueDateLabel(
                formatArabicDate(exam.dueDate),
                exam.dueDate,
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RescheduleProposalCard({
  plan,
  today,
  busy,
  onApprove,
  onReject,
  onDismissForToday,
}: RescheduleProposalCardProps) {
  const [quickDetailsOpen, setQuickDetailsOpen] = useState(false);

  if (!plan.hasProposal) {
    return null;
  }

  const strings = AR_STRINGS.reschedule;
  const isQuick = plan.mode === 'quick';
  const isExamsOnly = plan.mode === 'exams-only';
  const singleMove = isQuick ? plan.moves[0] : null;

  const modeLabel = isQuick
    ? strings.modeLabels.quick
    : isExamsOnly
      ? strings.modeLabels.examsOnly
      : strings.modeLabels.full;

  const heading = isExamsOnly ? strings.examsOnlyHeading : strings.cardHeading;
  const subtitle = isQuick
    ? strings.quickSubtitle
    : isExamsOnly
      ? strings.examsOnlySubtitle
      : strings.fullSubtitle;

  return (
    <section
      aria-labelledby="reschedule-proposal-heading"
      data-section="reschedule-proposal"
      data-reschedule-mode={plan.mode}
      className="rga-card-featured p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <h3
            id="reschedule-proposal-heading"
            className="text-xl text-[var(--text-primary)] inline-flex items-center gap-2"
          >
            {isExamsOnly ? (
              <AlertTriangle
                className="w-5 h-5 text-[var(--status-danger)] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <CalendarClock
                className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{heading}</span>
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {subtitle}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold shrink-0 self-start ${
            isExamsOnly
              ? 'border-[var(--status-danger-border)] text-[var(--status-danger)] bg-[var(--bg-card)]'
              : 'border-[var(--border-strong)] text-[var(--accent-brand)] bg-[var(--bg-card)]'
          }`}
        >
          {isExamsOnly ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{modeLabel}</span>
        </span>
      </div>

      {isQuick && singleMove && (
        <div className="space-y-3">
          <div className="rga-surface-muted p-4 space-y-2">
            <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
              {strings.quickSummaryLine(
                singleMove.title,
                formatDateReadable(singleMove.fromDate, today),
                formatDateReadable(singleMove.toDate, today),
              )}
            </p>
            {singleMove.clearedPreviousTime && singleMove.previousTime && (
              <p className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{strings.badges.clearedTime(singleMove.previousTime)}</span>
              </p>
            )}
            {singleMove.exceedsDailyCapacity && (
              <p className="text-xs text-[var(--status-warning)] inline-flex items-center gap-1.5 font-medium">
                <AlertTriangle
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{strings.badges.exceedsCapacity}</span>
              </p>
            )}
          </div>

          <button
            type="button"
            aria-expanded={quickDetailsOpen}
            aria-controls="reschedule-explanation-details"
            onClick={() => setQuickDetailsOpen((prev) => !prev)}
            className="rga-btn-secondary min-h-10 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 rga-focus-ring"
          >
            {quickDetailsOpen ? (
              <>
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{strings.buttons.hideDetails}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{strings.buttons.showDetails}</span>
              </>
            )}
          </button>

          {quickDetailsOpen && (
            <div className="space-y-4">
              {renderExplanationList(plan)}
              <ul className="space-y-3">{renderMoveItem(singleMove, today)}</ul>
            </div>
          )}
        </div>
      )}

      {!isQuick && !isExamsOnly && (
        <div className="space-y-4">
          {renderOverdueExamsBlock(plan.overdueExams)}
          {renderExplanationList(plan)}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-[var(--text-primary)]">
              {strings.movesListHeading}
            </h4>
            <ul className="space-y-3">
              {plan.moves.map((move) => renderMoveItem(move, today))}
            </ul>
          </div>
        </div>
      )}

      {isExamsOnly && renderOverdueExamsBlock(plan.overdueExams)}

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          {!isExamsOnly && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={onApprove}
                className="rga-btn-primary min-h-11 px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 rga-focus-ring disabled:opacity-60"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {busy
                    ? strings.buttons.applying
                    : isQuick
                      ? strings.buttons.approveQuick
                      : strings.buttons.approveFull}
                </span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onReject}
                className="rga-btn-secondary min-h-11 px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 rga-focus-ring disabled:opacity-60"
              >
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{strings.buttons.reject}</span>
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onDismissForToday}
            className="rga-btn-secondary min-h-11 px-4 py-2 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 rga-focus-ring disabled:opacity-60"
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{strings.buttons.dismissForToday}</span>
          </button>
        </div>

        {!isExamsOnly && (
          <p className="text-xs text-[var(--text-secondary)]">
            {strings.badges.deferUnchangedNote}
          </p>
        )}
      </div>
    </section>
  );
}
