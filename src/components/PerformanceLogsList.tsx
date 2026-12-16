import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  History,
  XCircle,
} from 'lucide-react';
import type {
  LessonRecord,
  PerformanceLogRecord,
  SubjectRecord,
  TaskRecord,
} from '@/src/db/database';
import {AR_STRINGS} from '@/src/i18n/ar';

export interface PerformanceLogsListProps {
  logs: readonly PerformanceLogRecord[];
  taskMap: ReadonlyMap<string, TaskRecord>;
  subjectMap: ReadonlyMap<string, SubjectRecord>;
  lessonMap: ReadonlyMap<string, LessonRecord>;
}

function renderAnswerChip(
  key: string,
  shortLabel: string,
  value: boolean | undefined,
  highlightWarningOnTrue = false,
) {
  if (value === undefined) return null;
  const text = value
    ? AR_STRINGS.tasks.logs.answerYes(shortLabel)
    : AR_STRINGS.tasks.logs.answerNo(shortLabel);

  const isWarning = highlightWarningOnTrue ? value : !value;
  const Icon = isWarning ? AlertTriangle : value ? CheckCircle2 : XCircle;
  const toneClass = isWarning
    ? 'text-[var(--status-warning)]'
    : 'text-[var(--status-success)]';

  return (
    <span
      key={key}
      className={`inline-flex items-center gap-1 text-xs font-medium ${toneClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

/**
 * يعرض سجلات performanceLogs المحفوظة محليًا (أحدثها أولًا).
 * للعرض والتسجيل فقط في المرحلة الأولى دون أي استخدام في التخطيط أو الأولويات.
 */
export function PerformanceLogsList({
  logs,
  taskMap,
  subjectMap,
  lessonMap,
}: PerformanceLogsListProps) {
  return (
    <section
      aria-labelledby="performance-logs-heading"
      data-section="performance-logs"
      className="rga-card p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <History
            className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h3
              id="performance-logs-heading"
              className="text-lg text-[var(--text-primary)]"
            >
              {AR_STRINGS.tasks.logs.heading}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {AR_STRINGS.tasks.logs.subtitle}
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {AR_STRINGS.tasks.logs.countLabel(logs.length)}
        </span>
      </div>

      {logs.length === 0 ? (
        <p className="rga-surface-muted p-4 text-xs sm:text-sm text-[var(--text-secondary)]">
          {AR_STRINGS.tasks.logs.empty}
        </p>
      ) : (
        <ul className="space-y-3">
          {logs.slice(0, 20).map((log) => {
            const taskTitle = log.taskId
              ? (taskMap.get(log.taskId)?.title ??
                AR_STRINGS.tasks.logs.deletedTaskFallback)
              : AR_STRINGS.tasks.logs.deletedTaskFallback;
            const subjectName = log.subjectId
              ? (subjectMap.get(log.subjectId)?.name ??
                AR_STRINGS.tasks.list.deletedSubjectFallback)
              : null;
            const lessonTitle = log.lessonId
              ? (lessonMap.get(log.lessonId)?.title ??
                AR_STRINGS.tasks.list.deletedLessonFallback)
              : null;

            const chips = [
              renderAnswerChip(
                'understood',
                AR_STRINGS.tasks.logs.shortLabels.understood,
                log.understood,
              ),
              renderAnswerChip(
                'neededReexplanation',
                AR_STRINGS.tasks.logs.shortLabels.neededReexplanation,
                log.neededReexplanation,
                true,
              ),
              renderAnswerChip(
                'wroteNotes',
                AR_STRINGS.tasks.logs.shortLabels.wroteNotes,
                log.wroteNotes,
              ),
              renderAnswerChip(
                'solvedExercises',
                AR_STRINGS.tasks.logs.shortLabels.solvedExercises,
                log.solvedExercises,
              ),
              renderAnswerChip(
                'needsReview',
                AR_STRINGS.tasks.logs.shortLabels.needsReview,
                log.needsReview,
                true,
              ),
            ].filter(Boolean);

            return (
              <li
                key={log.id}
                data-log-id={log.id}
                className="rga-surface-muted p-4 space-y-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {taskTitle}
                  </p>
                  <span
                    className="text-xs font-mono text-[var(--text-secondary)] tabular-nums"
                    dir="ltr"
                  >
                    {log.logDate}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] tabular-nums">
                    <Clock
                      className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{AR_STRINGS.tasks.logs.minutesBadge(log.actualMinutes)}</span>
                  </span>

                  {log.lessonStatusAfter && (
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                      <BookOpen
                        className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {AR_STRINGS.tasks.logs.lessonStatusBadge(
                          log.lessonStatusAfter,
                        )}
                      </span>
                    </span>
                  )}

                  {subjectName && (
                    <span>
                      {subjectName}
                      {lessonTitle ? ` · ${lessonTitle}` : ''}
                    </span>
                  )}
                </div>

                {chips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                    {chips}
                  </div>
                )}

                {log.unclearPoint && (
                  <p className="text-xs text-[var(--status-warning)] flex items-start gap-1.5 pt-1">
                    <HelpCircle
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      {AR_STRINGS.tasks.logs.unclearPointLabel} {log.unclearPoint}
                    </span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
