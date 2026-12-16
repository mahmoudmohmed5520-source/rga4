import {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  Calendar,
  CalendarClock,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Info,
  PauseCircle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {PerformanceLogsList} from '@/src/components/PerformanceLogsList';
import {PriorityFocusCard} from '@/src/components/PriorityFocusCard';
import {RescheduleProposalCard} from '@/src/components/RescheduleProposalCard';
import {TaskCompletionForm} from '@/src/components/TaskCompletionForm';
import {TaskForm} from '@/src/components/TaskForm';
import {
  formatStorageErrorMessage,
  LESSON_STATUSES,
  type LessonRecord,
  type LessonStatus,
  type PerformanceLogRecord,
  type StudentProfileRecord,
  type SubjectRecord,
  type TaskRecord,
} from '@/src/db/database';
import {
  applyReschedulePlan,
  clearRescheduleDismissal,
  completeTaskWithFollowUp,
  createTask,
  deleteTask,
  dismissRescheduleForDate,
  loadTasksSnapshot,
  undoReschedulePlan,
  updateTask,
  updateTaskLinkedLessonStatus,
  updateTaskStatus,
  type AppliedRescheduleSnapshot,
} from '@/src/db/tasksStore';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  formatArabicDate,
  getCairoTodayDateOnly,
  type DateOnlyString,
  type StandardWeekdayIndex,
} from '@/src/domain/cairoCalendar';
import {buildPriorityPlan} from '@/src/domain/planning';
import {buildReschedulePlan} from '@/src/domain/reschedule';
import {
  computeTasksSummary,
  DEFAULT_TASK_FILTERS,
  filterTasks,
  getTaskDueDateState,
  hasActiveTaskFilters,
  resolveFiltersToRevealTask,
  sortTasksForDisplay,
  TASK_STATUSES,
  TASK_TYPES,
  type PostCompletionInput,
  type TaskDueDateState,
  type TaskFilterState,
  type TaskInput,
  type TaskStatus,
  type TaskType,
} from '@/src/domain/tasks';
import {AR_STRINGS} from '@/src/i18n/ar';

function renderTypeBadge(type: TaskType) {
  const Icon =
    type === 'exam'
      ? GraduationCap
      : type === 'homework'
        ? BookOpenCheck
        : ClipboardList;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-brand)]">
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{AR_STRINGS.tasks.types[type]}</span>
    </span>
  );
}

function renderStatusBadge(status: TaskStatus) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-success)]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.statuses.completed}</span>
      </span>
    );
  }
  if (status === 'deferred') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-warning)]">
        <PauseCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.statuses.deferred}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{AR_STRINGS.tasks.statuses.pending}</span>
    </span>
  );
}

function renderDueStateBadge(state: TaskDueDateState) {
  if (state === 'completed') return null;
  if (state === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-danger)]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.dueStates.overdue}</span>
      </span>
    );
  }
  if (state === 'today') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-warning)]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.dueStates.today}</span>
      </span>
    );
  }
  if (state === 'undated') {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
        <CalendarOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.dueStates.undated}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
      <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{AR_STRINGS.tasks.dueStates.upcoming}</span>
    </span>
  );
}

function toErrorMessage(error: unknown): string {
  return (
    formatStorageErrorMessage(error) ||
    AR_STRINGS.tasks.notices.actionFailedGeneric
  );
}

export function TasksSection() {
  const [loading, setLoading] = useState(true);
  const [studentProfile, setStudentProfile] =
    useState<StudentProfileRecord | null>(null);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [performanceLogs, setPerformanceLogs] = useState<
    PerformanceLogRecord[]
  >([]);
  const [timeZone, setTimeZone] = useState<string>(DEFAULT_TIME_ZONE);
  const [weekStartDay, setWeekStartDay] = useState<StandardWeekdayIndex>(
    DEFAULT_WEEK_START_DAY,
  );
  // اختيار الجلسة الحالية فقط لتبديل المهمة الحالية بالتالية دون الحفظ في القاعدة
  const [preferredCurrentTaskId, setPreferredCurrentTaskId] = useState<
    string | null
  >(null);
  const [priorityNotice, setPriorityNotice] = useState<string | null>(null);

  // حالة إعادة الجدولة (المهمة 8ب): التراجع في حالة React للجلسة الحالية فقط، والإغلاق يُحفظ في appSettings
  const [rescheduleDismissedDate, setRescheduleDismissedDate] =
    useState<DateOnlyString | null>(null);
  const [lastAppliedReschedule, setLastAppliedReschedule] =
    useState<AppliedRescheduleSnapshot | null>(null);
  const [rescheduleBusy, setRescheduleBusy] = useState(false);
  const [rescheduleUndoing, setRescheduleUndoing] = useState(false);
  const [rescheduleNotice, setRescheduleNotice] = useState<string | null>(null);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const [filters, setFilters] = useState<TaskFilterState>(DEFAULT_TASK_FILTERS);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
  const [completionErrors, setCompletionErrors] = useState<string[]>([]);
  const [completionSubmitting, setCompletionSubmitting] = useState(false);

  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<string | null>(
    null,
  );
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(
    null,
  );
  const [listNotice, setListNotice] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const listNoticeRef = useRef<HTMLDivElement | null>(null);

  const scrollToTask = (taskId: string) => {
    if (typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-task-id="${taskId}"]`)
        ?.scrollIntoView?.({block: 'nearest'});
    });
  };

  const scrollToListNotice = () => {
    if (typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => {
      listNoticeRef.current?.scrollIntoView?.({block: 'nearest'});
    });
  };

  const applySnapshot = (
    snapshot: Awaited<ReturnType<typeof loadTasksSnapshot>>,
  ) => {
    setStudentProfile(snapshot.profile);
    setSubjects(snapshot.subjects);
    setLessons(snapshot.lessons);
    setTasks(snapshot.tasks);
    setPerformanceLogs(snapshot.performanceLogs);
    setTimeZone(snapshot.timeZone);
    setWeekStartDay(snapshot.weekStartDay);
    setRescheduleDismissedDate(snapshot.rescheduleDismissedDate);
  };

  const refreshAll = async () => {
    const snapshot = await loadTasksSnapshot();
    applySnapshot(snapshot);
  };

  useEffect(() => {
    let active = true;
    loadTasksSnapshot()
      .then((snapshot) => {
        if (!active) return;
        applySnapshot(snapshot);
      })
      .catch((error) => {
        if (!active) return;
        setListError(toErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const todayDate = getCairoTodayDateOnly(new Date(), timeZone);

  const subjectMap = useMemo(() => {
    const map = new Map<string, SubjectRecord>();
    for (const subject of subjects) map.set(subject.id, subject);
    return map;
  }, [subjects]);

  const lessonMap = useMemo(() => {
    const map = new Map<string, LessonRecord>();
    for (const lesson of lessons) map.set(lesson.id, lesson);
    return map;
  }, [lessons]);

  const taskMap = useMemo(() => {
    const map = new Map<string, TaskRecord>();
    for (const task of tasks) map.set(task.id, task);
    return map;
  }, [tasks]);

  const latestLogByTaskId = useMemo(() => {
    const map = new Map<string, PerformanceLogRecord>();
    for (const log of performanceLogs) {
      if (log.taskId && !map.has(log.taskId)) {
        map.set(log.taskId, log);
      }
    }
    return map;
  }, [performanceLogs]);

  const summary = useMemo(() => computeTasksSummary(tasks), [tasks]);

  const priorityPlan = useMemo(
    () =>
      buildPriorityPlan({
        tasks,
        subjects,
        lessons,
        today: todayDate,
        timeZone,
        weekStartDay,
        weeklyGoalHours: studentProfile?.weeklyGoalHours,
        preferredCurrentTaskId,
      }),
    [
      tasks,
      subjects,
      lessons,
      todayDate,
      timeZone,
      weekStartDay,
      studentProfile?.weeklyGoalHours,
      preferredCurrentTaskId,
    ],
  );

  const handleSwapToNext = () => {
    if (!priorityPlan.nextTask) return;
    setPreferredCurrentTaskId(priorityPlan.nextTask.task.id);
    setPriorityNotice(
      AR_STRINGS.planning.swapNotice(priorityPlan.nextTask.task.title),
    );
  };

  const handleRestoreSuggested = () => {
    setPreferredCurrentTaskId(null);
    setPriorityNotice(AR_STRINGS.planning.restoreNotice);
  };

  const reschedulePlan = useMemo(
    () =>
      buildReschedulePlan({
        tasks,
        subjects,
        lessons,
        today: todayDate,
        timeZone,
        weekStartDay,
        dailyTargetMinutes: studentProfile?.dailyTargetMinutes,
        weeklyGoalHours: studentProfile?.weeklyGoalHours,
      }),
    [
      tasks,
      subjects,
      lessons,
      todayDate,
      timeZone,
      weekStartDay,
      studentProfile?.dailyTargetMinutes,
      studentProfile?.weeklyGoalHours,
    ],
  );

  const isRescheduleDismissedToday = rescheduleDismissedDate === todayDate;

  const handleApproveReschedule = async () => {
    if (reschedulePlan.moves.length === 0 || rescheduleBusy) return;
    setRescheduleError(null);
    setRescheduleNotice(null);
    setRescheduleBusy(true);

    try {
      const result = await applyReschedulePlan(reschedulePlan.moves);
      if (!result.ok) {
        setRescheduleError(
          result.errors.join(' ') || AR_STRINGS.reschedule.notices.actionFailed,
        );
        return;
      }

      await refreshAll();
      if (result.data.appliedCount > 0) {
        setLastAppliedReschedule(result.data);
        setRescheduleNotice(
          AR_STRINGS.reschedule.notices.applied(result.data.appliedCount),
        );
      } else {
        setLastAppliedReschedule(null);
        setRescheduleNotice(AR_STRINGS.reschedule.notices.appliedNone);
      }
    } catch (error) {
      setRescheduleError(toErrorMessage(error));
    } finally {
      setRescheduleBusy(false);
    }
  };

  const handleUndoReschedule = async () => {
    if (!lastAppliedReschedule || rescheduleBusy || rescheduleUndoing) return;
    setRescheduleError(null);
    setRescheduleNotice(null);
    setRescheduleUndoing(true);

    try {
      const result = await undoReschedulePlan(
        lastAppliedReschedule.previousEntries,
      );
      if (!result.ok) {
        setRescheduleError(
          result.errors.join(' ') || AR_STRINGS.reschedule.notices.actionFailed,
        );
        return;
      }

      await refreshAll();
      setLastAppliedReschedule(null);
      if (result.data.restoredCount > 0 && result.data.skippedCount > 0) {
        setRescheduleNotice(
          AR_STRINGS.reschedule.notices.undoneWithSkipped(
            result.data.restoredCount,
            result.data.skippedCount,
          ),
        );
      } else if (result.data.restoredCount > 0) {
        setRescheduleNotice(
          AR_STRINGS.reschedule.notices.undone(result.data.restoredCount),
        );
      } else {
        setRescheduleNotice(AR_STRINGS.reschedule.notices.undoneNone);
      }
    } catch (error) {
      setRescheduleError(toErrorMessage(error));
    } finally {
      setRescheduleUndoing(false);
    }
  };

  const handleDismissOrRejectReschedule = async (kind: 'reject' | 'dismiss') => {
    if (rescheduleBusy) return;
    setRescheduleError(null);
    setRescheduleNotice(null);
    setRescheduleBusy(true);

    try {
      const result = await dismissRescheduleForDate(todayDate);
      if (!result.ok) {
        setRescheduleError(
          result.errors.join(' ') || AR_STRINGS.reschedule.notices.dismissFailed,
        );
        return;
      }

      await refreshAll();
      setRescheduleNotice(
        kind === 'reject'
          ? AR_STRINGS.reschedule.notices.rejected
          : AR_STRINGS.reschedule.notices.dismissed,
      );
    } catch (error) {
      setRescheduleError(toErrorMessage(error));
    } finally {
      setRescheduleBusy(false);
    }
  };

  const handleReopenReschedule = async () => {
    if (rescheduleBusy) return;
    setRescheduleError(null);
    setRescheduleNotice(null);
    setRescheduleBusy(true);

    try {
      const result = await clearRescheduleDismissal();
      if (!result.ok) {
        setRescheduleError(
          result.errors.join(' ') || AR_STRINGS.reschedule.notices.dismissFailed,
        );
        return;
      }
      await refreshAll();
    } catch (error) {
      setRescheduleError(toErrorMessage(error));
    } finally {
      setRescheduleBusy(false);
    }
  };

  const visibleTasks = useMemo(
    () => sortTasksForDisplay(filterTasks(tasks, filters)),
    [tasks, filters],
  );

  const revealTask = (task: TaskRecord, scroll = true): boolean => {
    const {filters: nextFilters, filtersAdjusted} = resolveFiltersToRevealTask(
      filters,
      task,
    );
    if (filtersAdjusted) {
      setFilters(nextFilters);
    }
    setHighlightedTaskId(task.id);
    if (scroll) {
      scrollToTask(task.id);
    }
    return filtersAdjusted;
  };

  const handleSubmitTaskForm = async (input: TaskInput): Promise<boolean> => {
    setFormErrors([]);
    setFormNotice(null);
    setListError(null);
    setFormSubmitting(true);

    try {
      const result = editingTask
        ? await updateTask(editingTask.id, input)
        : await createTask(input);

      if (!result.ok) {
        setFormErrors(result.errors);
        return false;
      }

      await refreshAll();
      const saved = result.data;
      const filtersAdjusted = revealTask(saved);
      const notice = saved.dueDate
        ? editingTask
          ? AR_STRINGS.tasks.notices.updated(
              saved.title,
              formatArabicDate(saved.dueDate),
              saved.dueDate,
              filtersAdjusted,
            )
          : AR_STRINGS.tasks.notices.created(
              AR_STRINGS.tasks.types[saved.type],
              saved.title,
              formatArabicDate(saved.dueDate),
              saved.dueDate,
              filtersAdjusted,
            )
        : editingTask
          ? AR_STRINGS.tasks.notices.updatedUndated(
              saved.title,
              filtersAdjusted,
            )
          : AR_STRINGS.tasks.notices.createdUndated(
              AR_STRINGS.tasks.types[saved.type],
              saved.title,
              filtersAdjusted,
            );

      setEditingTask(null);
      setFormNotice(notice);
      setListNotice(notice);
      return true;
    } catch (error) {
      setFormErrors([toErrorMessage(error)]);
      return false;
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleCompleteSubmit = async (
    task: TaskRecord,
    input: PostCompletionInput,
  ) => {
    setCompletionErrors([]);
    setListNotice(null);
    setListError(null);
    setCompletionSubmitting(true);

    try {
      const result = await completeTaskWithFollowUp(task.id, input);
      if (!result.ok) {
        setCompletionErrors(result.errors);
        return;
      }

      await refreshAll();
      const {task: updatedTask, performanceLog, updatedLesson} = result.data;
      setCompletingTaskId(null);
      const filtersAdjusted = revealTask(updatedTask, false);
      const lessonOutcome = updatedLesson
        ? {
            kind: 'updated' as const,
            lessonTitle: updatedLesson.title,
            status: updatedLesson.status,
          }
        : updatedTask.lessonId
          ? {kind: 'deleted' as const}
          : {kind: 'unlinked' as const};
      setListNotice(
        AR_STRINGS.tasks.notices.completed(
          updatedTask.title,
          performanceLog.actualMinutes,
          lessonOutcome,
          filtersAdjusted,
        ),
      );
      scrollToListNotice();
    } catch (error) {
      setCompletionErrors([toErrorMessage(error)]);
    } finally {
      setCompletionSubmitting(false);
    }
  };

  const handleChangeTaskStatus = async (
    task: TaskRecord,
    nextStatus: Extract<TaskStatus, 'pending' | 'deferred'>,
  ) => {
    setListNotice(null);
    setListError(null);

    try {
      const result = await updateTaskStatus(task.id, nextStatus);
      if (!result.ok) {
        setListError(
          result.errors.join(' ') || AR_STRINGS.tasks.notices.actionFailedGeneric,
        );
        return;
      }

      await refreshAll();
      if (completingTaskId === task.id) {
        setCompletingTaskId(null);
        setCompletionErrors([]);
      }
      const filtersAdjusted = revealTask(result.data);
      setListNotice(
        nextStatus === 'deferred'
          ? AR_STRINGS.tasks.notices.deferred(task.title, filtersAdjusted)
          : AR_STRINGS.tasks.notices.reopened(task.title, filtersAdjusted),
      );
    } catch (error) {
      setListError(toErrorMessage(error));
    }
  };

  const handleConfirmDeleteTask = async (task: TaskRecord) => {
    setListNotice(null);
    setListError(null);

    try {
      const result = await deleteTask(task.id);
      if (!result.ok) {
        setListError(
          result.errors.join(' ') || AR_STRINGS.tasks.notices.actionFailedGeneric,
        );
        return;
      }

      await refreshAll();
      setConfirmDeleteTaskId(null);
      if (editingTask?.id === task.id) {
        setEditingTask(null);
      }
      if (completingTaskId === task.id) {
        setCompletingTaskId(null);
        setCompletionErrors([]);
      }
      setListNotice(AR_STRINGS.tasks.notices.deleted(task.title));
    } catch (error) {
      setListError(toErrorMessage(error));
    }
  };

  const handleQuickLessonStatusChange = async (
    lesson: LessonRecord,
    nextStatus: LessonStatus,
  ) => {
    setListNotice(null);
    setListError(null);

    try {
      const result = await updateTaskLinkedLessonStatus(lesson.id, nextStatus);
      if (!result.ok) {
        setListError(
          result.errors.join(' ') || AR_STRINGS.tasks.notices.actionFailedGeneric,
        );
        return;
      }
      await refreshAll();
      setListNotice(
        AR_STRINGS.tasks.notices.lessonStatusUpdated(lesson.title, nextStatus),
      );
    } catch (error) {
      setListError(toErrorMessage(error));
    }
  };

  if (loading) {
    return (
      <div className="rga-card p-6 text-sm text-[var(--text-secondary)] flex items-center gap-2">
        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.tasks.pageLoading}</span>
      </div>
    );
  }

  const filtersActive = hasActiveTaskFilters(filters);

  return (
    <div className="space-y-6">
      {/* ترويسة القسم وملخص الأعداد البسيط */}
      <section className="rga-card-featured p-6 space-y-5">
        <div className="flex items-start gap-3">
          <ClipboardList
            className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <h2 className="text-xl text-[var(--text-primary)]">
              {AR_STRINGS.tasks.sectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {AR_STRINGS.tasks.sectionSubtitle}
            </p>
            <p className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5 leading-relaxed pt-0.5">
              <Info
                className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-brand)]"
                aria-hidden="true"
              />
              <span>{AR_STRINGS.tasks.recordingOnlyBanner}</span>
            </p>
            <p className="text-xs text-[var(--text-primary)] font-medium tabular-nums">
              {AR_STRINGS.tasks.settingsBannerLabel(timeZone)}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rga-surface-muted p-3 space-y-1">
            <dt className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" aria-hidden="true" />
              <span>{AR_STRINGS.tasks.summary.total}</span>
            </dt>
            <dd className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
              {summary.total}
            </dd>
          </div>
          <div className="rga-surface-muted p-3 space-y-1">
            <dt className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0" aria-hidden="true" />
              <span>{AR_STRINGS.tasks.summary.pending}</span>
            </dt>
            <dd className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
              {summary.pending}
            </dd>
          </div>
          <div className="rga-surface-muted p-3 space-y-1">
            <dt className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0" aria-hidden="true" />
              <span>{AR_STRINGS.tasks.summary.completed}</span>
            </dt>
            <dd className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
              {summary.completed}
            </dd>
          </div>
          <div className="rga-surface-muted p-3 space-y-1">
            <dt className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <PauseCircle className="w-3.5 h-3.5 text-[var(--status-warning)] shrink-0" aria-hidden="true" />
              <span>{AR_STRINGS.tasks.summary.deferred}</span>
            </dt>
            <dd className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
              {summary.deferred}
            </dd>
          </div>
        </dl>
      </section>

      <PriorityFocusCard
        plan={priorityPlan}
        notice={priorityNotice}
        onSwapToNext={handleSwapToNext}
        onRestoreSuggested={handleRestoreSuggested}
      />

      {rescheduleError && (
        <div
          role="alert"
          data-reschedule-error="true"
          className="rga-card border-[var(--status-danger-border)] p-4 text-xs sm:text-sm text-[var(--status-danger)] flex flex-wrap items-center justify-between gap-3"
        >
          <p className="flex items-start gap-2 min-w-0">
            <AlertCircle
              className="w-4 h-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{rescheduleError}</span>
          </p>
          <button
            type="button"
            onClick={() => setRescheduleError(null)}
            className="rga-btn-secondary min-h-9 px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 rga-focus-ring"
          >
            {AR_STRINGS.alerts.dismissAlert}
          </button>
        </div>
      )}

      {rescheduleNotice && (
        <p
          role="status"
          data-reschedule-notice="true"
          className="rga-surface-muted border-[var(--status-success-border)] px-4 py-3 text-xs sm:text-sm font-medium text-[var(--status-success)] flex items-start gap-2"
        >
          <CheckCircle2
            className="w-4 h-4 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>{rescheduleNotice}</span>
        </p>
      )}

      {lastAppliedReschedule && (
        <section
          aria-labelledby="reschedule-undo-heading"
          data-section="reschedule-undo"
          className="rga-card border-[var(--status-success-border)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <h3
              id="reschedule-undo-heading"
              className="text-sm sm:text-base font-bold text-[var(--text-primary)] inline-flex items-center gap-2"
            >
              <CheckCircle2
                className="w-4 h-4 text-[var(--status-success)] shrink-0"
                aria-hidden="true"
              />
              <span>
                {AR_STRINGS.reschedule.undoBanner.heading(
                  lastAppliedReschedule.appliedCount,
                )}
              </span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {AR_STRINGS.reschedule.undoBanner.sessionOnlyNote}
            </p>
            {lastAppliedReschedule.skippedCount > 0 && (
              <p className="text-xs text-[var(--status-warning)]">
                {AR_STRINGS.reschedule.undoBanner.skippedNote(
                  lastAppliedReschedule.skippedCount,
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={rescheduleUndoing || rescheduleBusy}
            onClick={() => void handleUndoReschedule()}
            className="rga-btn-secondary min-h-11 px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rga-focus-ring disabled:opacity-60"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {rescheduleUndoing
                ? AR_STRINGS.reschedule.buttons.undoing
                : AR_STRINGS.reschedule.buttons.undo}
            </span>
          </button>
        </section>
      )}

      {reschedulePlan.hasProposal && !isRescheduleDismissedToday && (
        <RescheduleProposalCard
          plan={reschedulePlan}
          today={todayDate}
          busy={rescheduleBusy || rescheduleUndoing}
          onApprove={() => void handleApproveReschedule()}
          onReject={() => void handleDismissOrRejectReschedule('reject')}
          onDismissForToday={() =>
            void handleDismissOrRejectReschedule('dismiss')
          }
        />
      )}

      {reschedulePlan.hasProposal && isRescheduleDismissedToday && (
        <div className="rga-surface-muted px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-secondary)] inline-flex items-center gap-1.5">
            <CalendarClock
              className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <span>{AR_STRINGS.reschedule.notices.dismissedHintLine}</span>
          </span>
          <button
            type="button"
            data-action="reopen-reschedule"
            disabled={rescheduleBusy}
            onClick={() => void handleReopenReschedule()}
            className="rga-btn-secondary min-h-9 px-3 py-1 text-xs font-semibold whitespace-nowrap rga-focus-ring disabled:opacity-60"
          >
            {AR_STRINGS.reschedule.buttons.reopen}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* عمود النموذج المستقل */}
        <div className="lg:col-span-5">
          <TaskForm
            subjects={subjects}
            lessons={lessons}
            defaultDueDate={todayDate}
            weekStartDay={weekStartDay}
            timeZone={timeZone}
            editingTask={editingTask}
            errors={formErrors}
            notice={formNotice}
            submitting={formSubmitting}
            titleInputRef={titleInputRef}
            onSubmit={handleSubmitTaskForm}
            onCancelEdit={() => {
              setEditingTask(null);
              setFormErrors([]);
              setFormNotice(null);
            }}
            onClearFeedback={() => {
              if (formErrors.length > 0) setFormErrors([]);
              if (formNotice) setFormNotice(null);
            }}
          />
        </div>

        {/* عمود القائمة والتصفية وسجل الأداء */}
        <div className="lg:col-span-7 space-y-6">
          <section
            aria-labelledby="tasks-list-heading"
            className="rga-card p-6 space-y-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
              <h3
                id="tasks-list-heading"
                className="text-xl text-[var(--text-primary)]"
              >
                {AR_STRINGS.tasks.filters.heading}
              </h3>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {AR_STRINGS.tasks.filters.showingCount(
                  visibleTasks.length,
                  tasks.length,
                )}
              </span>
            </div>

            {/* أدوات التصفية */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="filter-task-type"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.tasks.filters.typeLabel}
                </label>
                <select
                  id="filter-task-type"
                  value={filters.type}
                  onChange={(event) =>
                    setFilters((prev) => ({
                      ...prev,
                      type: event.target.value as TaskFilterState['type'],
                    }))
                  }
                  className="rga-input w-full min-h-10 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <option value="all">{AR_STRINGS.tasks.filters.allTypes}</option>
                  {TASK_TYPES.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {AR_STRINGS.tasks.types[typeOption]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="filter-task-status"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.tasks.filters.statusLabel}
                </label>
                <select
                  id="filter-task-status"
                  value={filters.status}
                  onChange={(event) =>
                    setFilters((prev) => ({
                      ...prev,
                      status: event.target.value as TaskFilterState['status'],
                    }))
                  }
                  className="rga-input w-full min-h-10 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <option value="all">
                    {AR_STRINGS.tasks.filters.allStatuses}
                  </option>
                  {TASK_STATUSES.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {AR_STRINGS.tasks.statuses[statusOption]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="filter-task-subject"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.tasks.filters.subjectLabel}
                </label>
                <select
                  id="filter-task-subject"
                  value={filters.subjectId}
                  onChange={(event) =>
                    setFilters((prev) => ({
                      ...prev,
                      subjectId: event.target.value,
                    }))
                  }
                  className="rga-input w-full min-h-10 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <option value="all">
                    {AR_STRINGS.tasks.filters.allSubjects}
                  </option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filtersActive && (
              <div>
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_TASK_FILTERS)}
                  className="rga-btn-secondary min-h-9 px-3 py-1 text-xs font-medium rga-focus-ring"
                >
                  {AR_STRINGS.tasks.filters.clearFilters}
                </button>
              </div>
            )}

            {listNotice && (
              <div
                ref={listNoticeRef}
                role="status"
                data-list-notice="true"
                className="rga-surface-muted border-[var(--status-success-border)] p-4 text-xs sm:text-sm font-medium text-[var(--status-success)] flex items-start gap-2"
              >
                <CheckCircle2
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{listNotice}</span>
              </div>
            )}

            {listError && (
              <div
                role="alert"
                className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs sm:text-sm text-[var(--status-danger)] flex flex-wrap items-center justify-between gap-3"
              >
                <p className="flex items-start gap-2 min-w-0">
                  <AlertCircle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{listError}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setListError(null)}
                  className="rga-btn-secondary min-h-9 px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 rga-focus-ring"
                >
                  {AR_STRINGS.alerts.dismissAlert}
                </button>
              </div>
            )}

            {/* قائمة المهام */}
            {tasks.length === 0 ? (
              <div className="rga-surface-muted p-6 space-y-3">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {AR_STRINGS.tasks.list.emptyTitle}
                </p>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  {AR_STRINGS.tasks.list.emptySubtitle}
                </p>
                <button
                  type="button"
                  onClick={() => titleInputRef.current?.focus()}
                  className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 rga-focus-ring"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{AR_STRINGS.tasks.list.emptyCta}</span>
                </button>
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="rga-surface-muted p-6 space-y-3">
                <p className="text-sm text-[var(--text-secondary)]">
                  {AR_STRINGS.tasks.list.filteredEmptyTitle}
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_TASK_FILTERS)}
                  className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs font-semibold rga-focus-ring"
                >
                  {AR_STRINGS.tasks.list.filteredEmptyCta}
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                {visibleTasks.map((task) => {
                  const subjectName = task.subjectId
                    ? (subjectMap.get(task.subjectId)?.name ??
                      AR_STRINGS.tasks.list.deletedSubjectFallback)
                    : null;
                  const linkedLesson = task.lessonId
                    ? (lessonMap.get(task.lessonId) ?? null)
                    : null;
                  const hasDeletedLesson = Boolean(
                    task.lessonId && !linkedLesson,
                  );
                  const dueState = getTaskDueDateState(task, todayDate);
                  const isCompleting = completingTaskId === task.id;
                  const isDeleting = confirmDeleteTaskId === task.id;
                  const isHighlighted = highlightedTaskId === task.id;
                  const completeFormId = `complete-task-${task.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                  const latestLog = latestLogByTaskId.get(task.id);

                  return (
                    <li
                      key={task.id}
                      data-task-id={task.id}
                      data-task-status={task.status}
                      data-task-due-state={dueState}
                      className={`rga-surface-muted p-4 space-y-4 ${
                        isCompleting || isHighlighted
                          ? 'border-[var(--accent-brand)]'
                          : dueState === 'overdue'
                            ? 'border-[var(--status-danger-border)]'
                            : ''
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {renderTypeBadge(task.type)}
                          <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
                          {renderStatusBadge(task.status)}
                          {dueState !== 'completed' && dueState !== 'undated' && (
                            <>
                              <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
                              {renderDueStateBadge(dueState)}
                            </>
                          )}
                        </div>

                        <p
                          className={`text-sm sm:text-base font-semibold ${
                            task.status === 'completed'
                              ? 'line-through text-[var(--text-secondary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                          {task.dueDate ? (
                            <>
                              <span>
                                {formatArabicDate(task.dueDate)}{' '}
                                <span className="font-mono" dir="ltr">
                                  ({task.dueDate})
                                </span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {task.dueTime ?? AR_STRINGS.tasks.list.fullDayLabel}
                              </span>
                            </>
                          ) : (
                            <span
                              data-undated-indicator="true"
                              className="inline-flex items-center gap-1 font-medium"
                            >
                              <CalendarOff
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{AR_STRINGS.tasks.list.undatedLabel}</span>
                            </span>
                          )}
                          {task.estimatedMinutes !== undefined && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {AR_STRINGS.tasks.list.estimatedMinutesLabel(
                                  task.estimatedMinutes,
                                )}
                              </span>
                            </>
                          )}
                          {subjectName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[var(--text-primary)] font-medium">
                                {subjectName}
                              </span>
                            </>
                          )}
                          {(task.deferCount ?? 0) > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[var(--status-warning)] font-medium">
                                {AR_STRINGS.tasks.list.deferCountLabel(
                                  task.deferCount!,
                                )}
                              </span>
                            </>
                          )}
                        </div>

                        {linkedLesson ? (
                          <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                              <BookOpen
                                className="w-3.5 h-3.5 text-[var(--accent-brand)] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{AR_STRINGS.tasks.list.linkedLessonLabel}</span>
                              <strong className="text-[var(--text-primary)] font-semibold">
                                {linkedLesson.title}
                              </strong>
                            </span>
                            <select
                              aria-label={AR_STRINGS.tasks.list.lessonStatusAria(
                                linkedLesson.title,
                              )}
                              data-field="quick-lesson-status"
                              value={linkedLesson.status}
                              disabled={isCompleting}
                              title={
                                isCompleting
                                  ? AR_STRINGS.tasks.list
                                      .lessonStatusDisabledWhileCompletingHint
                                  : undefined
                              }
                              onChange={(event) =>
                                void handleQuickLessonStatusChange(
                                  linkedLesson,
                                  event.target.value as LessonStatus,
                                )
                              }
                              className="rga-input min-h-9 px-2.5 py-1 text-xs disabled:opacity-55 disabled:cursor-not-allowed"
                            >
                              {LESSON_STATUSES.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {statusOption}
                                </option>
                              ))}
                            </select>
                            {isCompleting && (
                              <span className="text-xs text-[var(--text-secondary)]">
                                {
                                  AR_STRINGS.tasks.list
                                    .lessonStatusDisabledWhileCompletingHint
                                }
                              </span>
                            )}
                          </div>
                        ) : hasDeletedLesson ? (
                          <p className="text-xs text-[var(--text-secondary)]">
                            {AR_STRINGS.tasks.list.linkedLessonLabel}{' '}
                            {AR_STRINGS.tasks.list.deletedLessonFallback}
                          </p>
                        ) : null}

                        {task.notes && (
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {task.notes}
                          </p>
                        )}

                        {latestLog && (
                          <p className="text-xs font-medium text-[var(--status-success)] inline-flex items-center gap-1.5">
                            <CheckCircle2
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {AR_STRINGS.tasks.list.latestLogHint(
                                latestLog.actualMinutes,
                                latestLog.lessonStatusAfter,
                              )}
                            </span>
                          </p>
                        )}
                      </div>

                      {/* أزرار الإجراءات */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                        {task.status !== 'completed' && (
                          <button
                            type="button"
                            aria-expanded={isCompleting}
                            aria-controls={completeFormId}
                            onClick={() => {
                              if (isCompleting) {
                                setCompletingTaskId(null);
                                setCompletionErrors([]);
                              } else {
                                setCompletingTaskId(task.id);
                                setCompletionErrors([]);
                                setConfirmDeleteTaskId(null);
                              }
                            }}
                            className={`min-h-10 px-3 py-1.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors rga-focus-ring ${
                              isCompleting
                                ? 'bg-[var(--bg-active-soft)] border-[var(--border-strong)] text-[var(--accent-brand)]'
                                : 'bg-[var(--bg-card)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            <CheckCircle2
                              className="w-3.5 h-3.5 shrink-0 text-[var(--status-success)]"
                              aria-hidden="true"
                            />
                            <span>
                              {isCompleting
                                ? AR_STRINGS.tasks.list.closeCompleteAction
                                : AR_STRINGS.tasks.list.completeAction}
                            </span>
                          </button>
                        )}

                        {task.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleChangeTaskStatus(task, 'deferred')
                            }
                            className="rga-btn-secondary min-h-10 px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap rga-focus-ring"
                          >
                            <PauseCircle
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{AR_STRINGS.tasks.list.deferAction}</span>
                          </button>
                        )}

                        {task.status !== 'pending' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleChangeTaskStatus(task, 'pending')
                            }
                            className="rga-btn-secondary min-h-10 px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap rga-focus-ring"
                          >
                            <RotateCcw
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{AR_STRINGS.tasks.list.reopenAction}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setFormErrors([]);
                            setFormNotice(null);
                            setConfirmDeleteTaskId(null);
                          }}
                          className="rga-btn-secondary min-h-10 px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap rga-focus-ring"
                        >
                          <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{AR_STRINGS.tasks.list.editAction}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteTaskId(isDeleting ? null : task.id)
                          }
                          className="rga-btn-danger min-h-10 px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap rga-focus-ring"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{AR_STRINGS.tasks.list.deleteAction}</span>
                        </button>
                      </div>

                      {isDeleting && (
                        <div className="pt-3 border-t border-[var(--status-danger-border)] flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-[var(--status-danger)] inline-flex items-center gap-1.5">
                            <AlertTriangle
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {AR_STRINGS.tasks.list.deleteWarning(task.title)}
                            </span>
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleConfirmDeleteTask(task)}
                              className="rga-btn-danger min-h-10 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rga-focus-ring"
                            >
                              {AR_STRINGS.common.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTaskId(null)}
                              className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs whitespace-nowrap rga-focus-ring"
                            >
                              {AR_STRINGS.common.cancel}
                            </button>
                          </div>
                        </div>
                      )}

                      {isCompleting && (
                        <TaskCompletionForm
                          key={task.id}
                          formId={completeFormId}
                          task={task}
                          linkedLesson={linkedLesson}
                          hasDeletedLesson={hasDeletedLesson}
                          errors={completionErrors}
                          submitting={completionSubmitting}
                          onSubmit={(input) => handleCompleteSubmit(task, input)}
                          onCancel={() => {
                            setCompletingTaskId(null);
                            setCompletionErrors([]);
                          }}
                          onClearErrors={() => {
                            if (completionErrors.length > 0) {
                              setCompletionErrors([]);
                            }
                          }}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <PerformanceLogsList
            logs={performanceLogs}
            taskMap={taskMap}
            subjectMap={subjectMap}
            lessonMap={lessonMap}
          />
        </div>
      </div>
    </div>
  );
}
