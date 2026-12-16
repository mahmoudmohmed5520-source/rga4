import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Clock,
  FolderOpen,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {DateOnlyInput} from '@/src/components/DateOnlyInput';
import {
  createLesson,
  createSubject,
  createUnit,
  deleteLesson,
  deleteSubjectCascade,
  deleteUnitCascade,
  loadCurriculumSnapshot,
  saveStudentProfile,
  updateLesson,
  updateLessonStatus,
  updateSubject,
  updateUnit,
} from '@/src/db/curriculumStore';
import {
  computeSubjectProgress,
  DEFAULT_LESSON_IMPORTANCE,
  DEFAULT_LESSON_STATUS,
  LESSON_IMPORTANCES,
  LESSON_STATUSES,
  type LessonImportance,
  type LessonRecord,
  type LessonStatus,
  type StudentProfileRecord,
  type SubjectDifficulty,
  type SubjectRecord,
  type UnitRecord,
} from '@/src/domain/curriculum';
import {AR_STRINGS} from '@/src/i18n/ar';

function getDifficultyLabel(difficulty?: SubjectDifficulty): string {
  switch (difficulty) {
    case 'easy':
      return AR_STRINGS.curriculum.difficultyLabels.easy;
    case 'medium':
      return AR_STRINGS.curriculum.difficultyLabels.medium;
    case 'hard':
      return AR_STRINGS.curriculum.difficultyLabels.hard;
    default:
      return AR_STRINGS.curriculum.difficultyLabels.unspecified;
  }
}

function getLessonStatusIcon(status: LessonStatus) {
  if (status === 'مكتمل ومتقن') {
    return (
      <CheckCircle2
        className="w-4 h-4 text-[var(--status-success)] shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (status === 'يحتاج إلى مراجعة') {
    return (
      <AlertTriangle
        className="w-4 h-4 text-[var(--status-warning)] shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (status === 'لم يبدأ') {
    return (
      <CircleDashed
        className="w-4 h-4 text-[var(--text-secondary)] shrink-0"
        aria-hidden="true"
      />
    );
  }
  return (
    <Clock
      className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
      aria-hidden="true"
    />
  );
}

export function CurriculumSection() {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [units, setUnits] = useState<UnitRecord[]>([]);
  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const subjectNameInputRef = useRef<HTMLInputElement | null>(null);
  const unitTitleInputRef = useRef<HTMLInputElement | null>(null);
  const lessonTitleInputRef = useRef<HTMLInputElement | null>(null);

  // حالة الملف الدراسي
  const [stage, setStage] = useState('');
  const [grade, setGrade] = useState('');
  const [educationSystem, setEducationSystem] = useState('');
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState('120');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState('14');
  const [profileErrors, setProfileErrors] = useState<string[]>([]);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // حالة نموذج المادة (إضافة / تعديل)
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [subjectDifficulty, setSubjectDifficulty] = useState<string>('');
  const [subjectNotes, setSubjectNotes] = useState('');
  const [subjectErrors, setSubjectErrors] = useState<string[]>([]);
  const [subjectNotice, setSubjectNotice] = useState<string | null>(null);
  const [confirmDeleteSubjectId, setConfirmDeleteSubjectId] = useState<
    string | null
  >(null);

  // حالة نموذج الوحدة (إضافة / تعديل)
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [unitTitle, setUnitTitle] = useState('');
  const [unitOrder, setUnitOrder] = useState('');
  const [unitErrors, setUnitErrors] = useState<string[]>([]);
  const [unitNotice, setUnitNotice] = useState<string | null>(null);
  const [confirmDeleteUnitId, setConfirmDeleteUnitId] = useState<string | null>(
    null,
  );

  // حالة نموذج الدرس (إضافة / تعديل)
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonUnitId, setLessonUnitId] = useState('');
  const [lessonStatus, setLessonStatus] =
    useState<LessonStatus>(DEFAULT_LESSON_STATUS);
  const [lessonImportance, setLessonImportance] = useState<LessonImportance>(
    DEFAULT_LESSON_IMPORTANCE,
  );
  const [lessonTargetDate, setLessonTargetDate] = useState('');
  const [lessonTargetTime, setLessonTargetTime] = useState('');
  const [lessonEstimatedMinutes, setLessonEstimatedMinutes] = useState('');
  const [lessonNotes, setLessonNotes] = useState('');
  const [lessonErrors, setLessonErrors] = useState<string[]>([]);
  const [lessonNotice, setLessonNotice] = useState<string | null>(null);
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<
    string | null
  >(null);

  const applyProfileToForm = (profile: StudentProfileRecord | null) => {
    if (!profile) {
      return;
    }
    setStage(profile.stage);
    setGrade(profile.grade);
    setEducationSystem(profile.educationSystem);
    setDailyTargetMinutes(String(profile.dailyTargetMinutes));
    setWeeklyGoalHours(String(profile.weeklyGoalHours));
  };

  const refreshCurriculum = async (preferredSubjectId?: string | null) => {
    const snapshot = await loadCurriculumSnapshot();
    applyProfileToForm(snapshot.profile);
    setSubjects(snapshot.subjects);
    setUnits(snapshot.units);
    setLessons(snapshot.lessons);

    const targetId =
      preferredSubjectId !== undefined ? preferredSubjectId : selectedSubjectId;
    if (targetId && snapshot.subjects.some((s) => s.id === targetId)) {
      setSelectedSubjectId(targetId);
    } else if (snapshot.subjects.length > 0) {
      setSelectedSubjectId(snapshot.subjects[0].id);
    } else {
      setSelectedSubjectId(null);
    }
  };

  useEffect(() => {
    let active = true;
    loadCurriculumSnapshot()
      .then((snapshot) => {
        if (!active) return;
        applyProfileToForm(snapshot.profile);
        setSubjects(snapshot.subjects);
        setUnits(snapshot.units);
        setLessons(snapshot.lessons);
        if (snapshot.subjects.length > 0) {
          setSelectedSubjectId(snapshot.subjects[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? null,
    [subjects, selectedSubjectId],
  );

  const selectedSubjectUnits = useMemo(
    () =>
      units
        .filter((u) => u.subjectId === selectedSubjectId)
        .sort((a, b) => a.order - b.order),
    [units, selectedSubjectId],
  );

  const selectedSubjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === selectedSubjectId),
    [lessons, selectedSubjectId],
  );

  const unitMap = useMemo(() => {
    const map = new Map<string, UnitRecord>();
    for (const unit of units) {
      map.set(unit.id, unit);
    }
    return map;
  }, [units]);

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileErrors([]);
    setProfileNotice(null);
    setSavingProfile(true);

    const result = await saveStudentProfile({
      stage,
      grade,
      educationSystem,
      dailyTargetMinutes: Number(dailyTargetMinutes),
      weeklyGoalHours: Number(weeklyGoalHours),
    });

    setSavingProfile(false);
    if (!result.ok) {
      setProfileErrors(result.errors);
      return;
    }

    applyProfileToForm(result.data);
    setProfileNotice(AR_STRINGS.curriculum.profileSavedNotice);
  };

  const resetSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjectName('');
    setSubjectDifficulty('');
    setSubjectNotes('');
    setSubjectErrors([]);
  };

  const handleSubmitSubject = async (event: FormEvent) => {
    event.preventDefault();
    setSubjectErrors([]);
    setSubjectNotice(null);

    const difficultyValue =
      subjectDifficulty === 'easy' ||
      subjectDifficulty === 'medium' ||
      subjectDifficulty === 'hard'
        ? subjectDifficulty
        : undefined;

    const result = editingSubjectId
      ? await updateSubject(editingSubjectId, {
          name: subjectName,
          difficulty: difficultyValue,
          notes: subjectNotes,
        })
      : await createSubject({
          name: subjectName,
          difficulty: difficultyValue,
          notes: subjectNotes,
        });

    if (!result.ok) {
      setSubjectErrors(result.errors);
      return;
    }

    resetSubjectForm();
    setSubjectNotice(AR_STRINGS.curriculum.subjectSavedNotice);
    await refreshCurriculum(result.data.id);
  };

  const handleStartEditSubject = (subject: SubjectRecord) => {
    setEditingSubjectId(subject.id);
    setSubjectName(subject.name);
    setSubjectDifficulty(subject.difficulty ?? '');
    setSubjectNotes(subject.notes ?? '');
    setSubjectErrors([]);
    setSubjectNotice(null);
  };

  const handleConfirmDeleteSubject = async (subjectId: string) => {
    setSubjectErrors([]);
    setSubjectNotice(null);
    const result = await deleteSubjectCascade(subjectId);
    if (!result.ok) {
      setSubjectErrors(result.errors);
      return;
    }

    setConfirmDeleteSubjectId(null);
    if (editingSubjectId === subjectId) {
      resetSubjectForm();
    }
    setSubjectNotice(AR_STRINGS.curriculum.subjectDeletedNotice);
    const nextSelected =
      selectedSubjectId === subjectId ? null : selectedSubjectId;
    await refreshCurriculum(nextSelected);
  };

  const resetUnitForm = () => {
    setEditingUnitId(null);
    setUnitTitle('');
    setUnitOrder('');
    setUnitErrors([]);
  };

  const handleSubmitUnit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedSubjectId) return;
    setUnitErrors([]);
    setUnitNotice(null);

    const parsedOrder = unitOrder.trim() === '' ? undefined : Number(unitOrder);
    const payload = {
      subjectId: selectedSubjectId,
      title: unitTitle,
      order: parsedOrder,
    };

    const result = editingUnitId
      ? await updateUnit(editingUnitId, payload)
      : await createUnit(payload);

    if (!result.ok) {
      setUnitErrors(result.errors);
      return;
    }

    resetUnitForm();
    setUnitNotice(AR_STRINGS.curriculum.unitSavedNotice);
    await refreshCurriculum(selectedSubjectId);
  };

  const handleStartEditUnit = (unit: UnitRecord) => {
    setEditingUnitId(unit.id);
    setUnitTitle(unit.title);
    setUnitOrder(String(unit.order));
    setUnitErrors([]);
    setUnitNotice(null);
  };

  const handleConfirmDeleteUnit = async (unitId: string) => {
    setUnitErrors([]);
    setUnitNotice(null);
    const result = await deleteUnitCascade(unitId);
    if (!result.ok) {
      setUnitErrors(result.errors);
      return;
    }

    setConfirmDeleteUnitId(null);
    if (editingUnitId === unitId) {
      resetUnitForm();
    }
    if (lessonUnitId === unitId) {
      setLessonUnitId('');
    }
    setUnitNotice(AR_STRINGS.curriculum.unitDeletedNotice);
    await refreshCurriculum(selectedSubjectId);
  };

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonUnitId('');
    setLessonStatus(DEFAULT_LESSON_STATUS);
    setLessonImportance(DEFAULT_LESSON_IMPORTANCE);
    setLessonTargetDate('');
    setLessonTargetTime('');
    setLessonEstimatedMinutes('');
    setLessonNotes('');
    setLessonErrors([]);
  };

  const handleSubmitLesson = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedSubjectId) return;
    setLessonErrors([]);
    setLessonNotice(null);

    const estimated =
      lessonEstimatedMinutes.trim() === ''
        ? undefined
        : Number(lessonEstimatedMinutes);

    const payload = {
      subjectId: selectedSubjectId,
      unitId: lessonUnitId || undefined,
      title: lessonTitle,
      status: lessonStatus,
      importance: lessonImportance,
      targetDate: lessonTargetDate || undefined,
      targetTime: lessonTargetDate && lessonTargetTime ? lessonTargetTime : undefined,
      estimatedMinutes: estimated,
      notes: lessonNotes || undefined,
    };

    const result = editingLessonId
      ? await updateLesson(editingLessonId, payload)
      : await createLesson(payload);

    if (!result.ok) {
      setLessonErrors(result.errors);
      return;
    }

    resetLessonForm();
    setLessonNotice(AR_STRINGS.curriculum.lessonSavedNotice);
    await refreshCurriculum(selectedSubjectId);
  };

  const handleStartEditLesson = (lesson: LessonRecord) => {
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonUnitId(lesson.unitId ?? '');
    setLessonStatus(lesson.status);
    setLessonImportance(lesson.importance ?? DEFAULT_LESSON_IMPORTANCE);
    setLessonTargetDate(lesson.targetDate ?? '');
    setLessonTargetTime(lesson.targetTime ?? '');
    setLessonEstimatedMinutes(
      lesson.estimatedMinutes !== undefined ? String(lesson.estimatedMinutes) : '',
    );
    setLessonNotes(lesson.notes ?? '');
    setLessonErrors([]);
    setLessonNotice(null);
  };

  const handleChangeLessonStatus = async (
    lessonId: string,
    nextStatus: LessonStatus,
  ) => {
    setLessonErrors([]);
    setLessonNotice(null);
    const result = await updateLessonStatus(lessonId, nextStatus);
    if (!result.ok) {
      setLessonErrors(result.errors);
      return;
    }
    setLessonNotice(AR_STRINGS.curriculum.lessonStatusUpdatedNotice);
    await refreshCurriculum(selectedSubjectId);
  };

  const handleConfirmDeleteLesson = async (lessonId: string) => {
    setLessonErrors([]);
    setLessonNotice(null);
    const result = await deleteLesson(lessonId);
    if (!result.ok) {
      setLessonErrors(result.errors);
      return;
    }
    setConfirmDeleteLessonId(null);
    if (editingLessonId === lessonId) {
      resetLessonForm();
    }
    setLessonNotice(AR_STRINGS.curriculum.lessonDeletedNotice);
    await refreshCurriculum(selectedSubjectId);
  };

  if (loading) {
    return (
      <div className="rga-card p-6 text-sm text-[var(--text-secondary)] flex items-center gap-2">
        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.curriculum.pageLoading}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. الملف الدراسي والأهداف */}
      <section
        aria-labelledby="student-profile-heading"
        className="rga-card-featured p-6 space-y-6"
      >
        <div className="flex items-start gap-3">
          <GraduationCap
            className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2
              id="student-profile-heading"
              className="text-xl text-[var(--text-primary)]"
            >
              {AR_STRINGS.curriculum.profileTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {AR_STRINGS.curriculum.profileSubtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <label
                htmlFor="profile-stage"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {AR_STRINGS.curriculum.profileStageLabel}
              </label>
              <input
                id="profile-stage"
                type="text"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                placeholder={AR_STRINGS.curriculum.profileStagePlaceholder}
                className="rga-input w-full min-h-11 px-4 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="profile-grade"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {AR_STRINGS.curriculum.profileGradeLabel}
              </label>
              <input
                id="profile-grade"
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder={AR_STRINGS.curriculum.profileGradePlaceholder}
                className="rga-input w-full min-h-11 px-4 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="profile-system"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {AR_STRINGS.curriculum.profileSystemLabel}
              </label>
              <input
                id="profile-system"
                type="text"
                value={educationSystem}
                onChange={(e) => setEducationSystem(e.target.value)}
                placeholder={AR_STRINGS.curriculum.profileSystemPlaceholder}
                className="rga-input w-full min-h-11 px-4 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="profile-daily-minutes"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {AR_STRINGS.curriculum.profileDailyTargetLabel}
              </label>
              <input
                id="profile-daily-minutes"
                type="number"
                min={15}
                max={960}
                value={dailyTargetMinutes}
                onChange={(e) => setDailyTargetMinutes(e.target.value)}
                className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="profile-weekly-hours"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {AR_STRINGS.curriculum.profileWeeklyTargetLabel}
              </label>
              <input
                id="profile-weekly-hours"
                type="number"
                min={1}
                max={100}
                step={0.5}
                value={weeklyGoalHours}
                onChange={(e) => setWeeklyGoalHours(e.target.value)}
                className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          {profileErrors.length > 0 && (
            <div
              role="alert"
              className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs sm:text-sm text-[var(--status-danger)] space-y-1"
            >
              {profileErrors.map((err) => (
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
              disabled={savingProfile}
              className="rga-btn-primary min-h-11 px-6 py-2 disabled:opacity-50 text-sm font-semibold whitespace-nowrap shrink-0 rga-focus-ring"
            >
              {savingProfile
                ? AR_STRINGS.common.saving
                : AR_STRINGS.curriculum.profileSaveButton}
            </button>
            {profileNotice && (
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--status-success)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{profileNotice}</span>
              </span>
            )}
          </div>
        </form>
      </section>

      {/* 2. المواد والوحدات والدروس */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* عمود المواد الدراسية */}
        <section
          aria-labelledby="subjects-list-heading"
          className="lg:col-span-5 rga-card p-6 space-y-6"
        >
          <div className="flex items-start gap-3">
            <BookOpen
              className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-1"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2
                id="subjects-list-heading"
                className="text-xl text-[var(--text-primary)]"
              >
                {AR_STRINGS.curriculum.subjectsTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {AR_STRINGS.curriculum.subjectsSubtitle}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmitSubject}
            className="space-y-4 pt-4 border-t border-[var(--border-subtle)]"
          >
            <h3 className="text-lg text-[var(--text-primary)]">
              {editingSubjectId
                ? AR_STRINGS.curriculum.editSubjectTitle
                : AR_STRINGS.curriculum.addSubjectTitle}
            </h3>

            <div className="space-y-2">
              <label
                htmlFor="subject-name"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {AR_STRINGS.curriculum.subjectNameLabel}
              </label>
              <input
                ref={subjectNameInputRef}
                id="subject-name"
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder={AR_STRINGS.curriculum.subjectNamePlaceholder}
                className="rga-input w-full min-h-11 px-4 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="subject-difficulty"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.curriculum.subjectDifficultyLabel}
                </label>
                <select
                  id="subject-difficulty"
                  value={subjectDifficulty}
                  onChange={(e) => setSubjectDifficulty(e.target.value)}
                  className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                >
                  <option value="">
                    {AR_STRINGS.curriculum.difficultyLabels.unspecified}
                  </option>
                  <option value="easy">
                    {AR_STRINGS.curriculum.difficultyLabels.easy}
                  </option>
                  <option value="medium">
                    {AR_STRINGS.curriculum.difficultyLabels.medium}
                  </option>
                  <option value="hard">
                    {AR_STRINGS.curriculum.difficultyLabels.hard}
                  </option>
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="subject-notes"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {AR_STRINGS.curriculum.subjectNotesLabel}
                </label>
                <input
                  id="subject-notes"
                  type="text"
                  value={subjectNotes}
                  onChange={(e) => setSubjectNotes(e.target.value)}
                  placeholder={AR_STRINGS.curriculum.subjectNotesPlaceholder}
                  className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                />
              </div>
            </div>

            {subjectErrors.length > 0 && (
              <div
                role="alert"
                className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs text-[var(--status-danger)] space-y-1"
              >
                {subjectErrors.map((err) => (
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
                className="rga-btn-primary min-h-11 px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 rga-focus-ring"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {editingSubjectId
                    ? AR_STRINGS.curriculum.subjectSaveButton
                    : AR_STRINGS.curriculum.subjectAddButton}
                </span>
              </button>

              {editingSubjectId && (
                <button
                  type="button"
                  onClick={resetSubjectForm}
                  className="rga-btn-secondary min-h-11 px-4 py-2 text-sm whitespace-nowrap shrink-0 rga-focus-ring"
                >
                  {AR_STRINGS.common.cancel}
                </button>
              )}

              {subjectNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-success)]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{subjectNotice}</span>
                </span>
              )}
            </div>
          </form>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-4">
            {subjects.length === 0 ? (
              <div className="rga-surface-muted p-4 space-y-4">
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {AR_STRINGS.curriculum.subjectEmptyState}
                </p>
                <button
                  type="button"
                  onClick={() => subjectNameInputRef.current?.focus()}
                  className="rga-btn-secondary min-h-11 px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 rga-focus-ring"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{AR_STRINGS.curriculum.subjectEmptyCta}</span>
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                {subjects.map((subject) => {
                  const subUnits = units.filter(
                    (u) => u.subjectId === subject.id,
                  );
                  const subLessons = lessons.filter(
                    (l) => l.subjectId === subject.id,
                  );
                  const progress = computeSubjectProgress(subLessons);
                  const isSelected = selectedSubjectId === subject.id;
                  const isDeleting = confirmDeleteSubjectId === subject.id;
                  const progressPercent = progress.completionPercent ?? 0;

                  return (
                    <li key={subject.id}>
                      <div
                        className={`rounded-2xl border p-4 transition-colors ${
                          isSelected
                            ? 'bg-[var(--bg-card)] border-2 border-[var(--accent-brand)]'
                            : 'bg-[var(--bg-surface-muted)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSubjectId(subject.id);
                              resetUnitForm();
                              resetLessonForm();
                            }}
                            className="text-start flex-1 min-w-0 space-y-2 rounded-2xl rga-focus-ring"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-sm font-semibold truncate ${
                                  isSelected
                                    ? 'text-[var(--accent-brand)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {subject.name}
                              </span>

                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums shrink-0 ${
                                  progress.totalLessons === 0
                                    ? 'text-[var(--text-secondary)]'
                                    : progressPercent === 100
                                      ? 'text-[var(--status-success)]'
                                      : 'text-[var(--accent-brand)]'
                                }`}
                              >
                                {progress.totalLessons === 0 ? (
                                  <CircleDashed
                                    className="w-3.5 h-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : progressPercent === 100 ? (
                                  <CheckCircle2
                                    className="w-3.5 h-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <TrendingUp
                                    className="w-3.5 h-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {AR_STRINGS.curriculum.progressStatusPrefix}{' '}
                                  {progress.displayLabel}
                                </span>
                              </span>
                            </div>

                            {progress.totalLessons > 0 && (
                              <div
                                className="w-full h-2 rounded-full bg-[var(--bg-input)] border border-[var(--border-subtle)] overflow-hidden"
                                aria-hidden="true"
                              >
                                <div
                                  className={`h-full rounded-full ${
                                    progressPercent === 100
                                      ? 'bg-[var(--status-success)]'
                                      : 'bg-[var(--accent-brand)]'
                                  }`}
                                  style={{width: `${progressPercent}%`}}
                                />
                              </div>
                            )}

                            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                              {AR_STRINGS.curriculum.subjectStatsLine(
                                subUnits.length,
                                subLessons.length,
                                progress.masteredLessons,
                              )}{' '}
                              · {getDifficultyLabel(subject.difficulty)}
                            </p>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditSubject(subject)}
                              aria-label={`${AR_STRINGS.common.edit} ${subject.name}`}
                              className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteSubjectId(
                                  isDeleting ? null : subject.id,
                                )
                              }
                              aria-label={`${AR_STRINGS.common.delete} ${subject.name}`}
                              className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {isDeleting && (
                          <div className="mt-4 pt-4 border-t border-[var(--status-danger-border)] space-y-3">
                            <p className="text-xs text-[var(--status-danger)] leading-relaxed flex items-start gap-2">
                              <AlertTriangle
                                className="w-4 h-4 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>
                                {AR_STRINGS.curriculum.subjectDeleteWarning(
                                  subject.name,
                                  subUnits.length,
                                  subLessons.length,
                                )}
                              </span>
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleConfirmDeleteSubject(subject.id)
                                }
                                className="rga-btn-danger min-h-10 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rga-focus-ring"
                              >
                                {AR_STRINGS.common.confirmDelete}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSubjectId(null)}
                                className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs whitespace-nowrap rga-focus-ring"
                              >
                                {AR_STRINGS.common.cancel}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* عمود تفاصيل المادة: الوحدات والدروس */}
        <section className="lg:col-span-7 space-y-6">
          {!selectedSubject ? (
            <div className="rga-card p-6 space-y-4">
              <div className="flex items-start gap-3">
                <FolderOpen
                  className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {AR_STRINGS.curriculum.subjectEmptyState}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => subjectNameInputRef.current?.focus()}
                  className="rga-btn-primary min-h-11 px-6 py-2 text-sm font-semibold inline-flex items-center gap-2 rga-focus-ring"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{AR_STRINGS.curriculum.subjectEmptyCta}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* قسم الوحدات */}
              <section
                aria-labelledby="units-heading"
                className="rga-card p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Layers
                      className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
                      aria-hidden="true"
                    />
                    <h2
                      id="units-heading"
                      className="text-xl text-[var(--text-primary)]"
                    >
                      {AR_STRINGS.curriculum.selectedSubjectHeader(
                        selectedSubject.name,
                      )}{' '}
                      · {AR_STRINGS.curriculum.unitsTitle}
                    </h2>
                  </div>
                </div>

                <form
                  onSubmit={handleSubmitUnit}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
                >
                  <div className="sm:col-span-6 space-y-2">
                    <label
                      htmlFor="unit-title"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {AR_STRINGS.curriculum.unitTitleLabel}
                    </label>
                    <input
                      ref={unitTitleInputRef}
                      id="unit-title"
                      type="text"
                      value={unitTitle}
                      onChange={(e) => setUnitTitle(e.target.value)}
                      placeholder={AR_STRINGS.curriculum.unitTitlePlaceholder}
                      className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <label
                      htmlFor="unit-order"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {AR_STRINGS.curriculum.unitOrderLabel}
                    </label>
                    <input
                      id="unit-order"
                      type="number"
                      min={1}
                      value={unitOrder}
                      onChange={(e) => setUnitOrder(e.target.value)}
                      placeholder={String(selectedSubjectUnits.length + 1)}
                      className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums"
                    />
                  </div>

                  <div className="sm:col-span-4 flex items-center gap-2">
                    <button
                      type="submit"
                      className="rga-btn-secondary w-full min-h-11 px-4 py-2 text-sm font-semibold whitespace-nowrap rga-focus-ring"
                    >
                      {editingUnitId
                        ? AR_STRINGS.curriculum.unitSaveButton
                        : AR_STRINGS.curriculum.unitAddButton}
                    </button>
                    {editingUnitId && (
                      <button
                        type="button"
                        onClick={resetUnitForm}
                        className="rga-btn-secondary min-h-11 px-4 py-2 text-xs whitespace-nowrap rga-focus-ring"
                      >
                        {AR_STRINGS.common.cancel}
                      </button>
                    )}
                  </div>
                </form>

                {unitErrors.length > 0 && (
                  <div
                    role="alert"
                    className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs text-[var(--status-danger)] space-y-1"
                  >
                    {unitErrors.map((err) => (
                      <p key={err} className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{err}</span>
                      </p>
                    ))}
                  </div>
                )}

                {unitNotice && (
                  <p className="text-xs font-medium text-[var(--status-success)] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{unitNotice}</span>
                  </p>
                )}

                {selectedSubjectUnits.length === 0 ? (
                  <div className="rga-surface-muted p-4 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {AR_STRINGS.curriculum.unitsEmptyState}
                    </p>
                    <button
                      type="button"
                      onClick={() => unitTitleInputRef.current?.focus()}
                      className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 rga-focus-ring"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{AR_STRINGS.curriculum.unitEmptyCta}</span>
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {selectedSubjectUnits.map((unit) => {
                      const unitLessonCount = selectedSubjectLessons.filter(
                        (l) => l.unitId === unit.id,
                      ).length;
                      const isDeletingUnit = confirmDeleteUnitId === unit.id;

                      return (
                        <li key={unit.id} className="py-3 space-y-2">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums me-2">
                                #{unit.order}
                              </span>
                              <span className="text-sm font-medium text-[var(--text-primary)]">
                                {unit.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartEditUnit(unit)}
                                aria-label={`${AR_STRINGS.curriculum.unitEditButton} ${unit.title}`}
                                className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteUnitId(
                                    isDeletingUnit ? null : unit.id,
                                  )
                                }
                                aria-label={`${AR_STRINGS.common.delete} ${unit.title}`}
                                className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {isDeletingUnit && (
                            <div className="pt-3 border-t border-[var(--status-danger-border)] flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs text-[var(--status-danger)] inline-flex items-center gap-1.5">
                                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>
                                  {AR_STRINGS.curriculum.unitDeleteWarning(
                                    unit.title,
                                    unitLessonCount,
                                  )}
                                </span>
                              </p>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleConfirmDeleteUnit(unit.id)
                                  }
                                  className="rga-btn-danger min-h-10 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rga-focus-ring"
                                >
                                  {AR_STRINGS.common.confirmDelete}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUnitId(null)}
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
              </section>

              {/* قسم الدروس */}
              <section
                aria-labelledby="lessons-heading"
                className="rga-card p-6 space-y-6"
              >
                <div className="space-y-1">
                  <h2
                    id="lessons-heading"
                    className="text-xl text-[var(--text-primary)]"
                  >
                    {AR_STRINGS.curriculum.lessonsTitle}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {AR_STRINGS.curriculum.lessonDefaultStatusHint}{' '}
                    {AR_STRINGS.curriculum.lessonDateHint}
                  </p>
                </div>

                <form
                  onSubmit={handleSubmitLesson}
                  className="space-y-4 pt-4 border-t border-[var(--border-subtle)]"
                >
                  <h3 className="text-lg text-[var(--text-primary)]">
                    {editingLessonId
                      ? AR_STRINGS.curriculum.editLessonTitle
                      : AR_STRINGS.curriculum.addLessonTitle}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-title"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonTitleLabel}
                      </label>
                      <input
                        ref={lessonTitleInputRef}
                        id="lesson-title"
                        type="text"
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        placeholder={AR_STRINGS.curriculum.lessonTitlePlaceholder}
                        className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-unit"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonUnitLabel}
                      </label>
                      <select
                        id="lesson-unit"
                        value={lessonUnitId}
                        onChange={(e) => setLessonUnitId(e.target.value)}
                        className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                      >
                        <option value="">
                          {AR_STRINGS.curriculum.lessonNoUnitOption}
                        </option>
                        {selectedSubjectUnits.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            #{unit.order} · {unit.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-status"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonStatusLabel}
                      </label>
                      <select
                        id="lesson-status"
                        value={lessonStatus}
                        onChange={(e) =>
                          setLessonStatus(e.target.value as LessonStatus)
                        }
                        className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                      >
                        {LESSON_STATUSES.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-importance"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonImportanceLabel}
                      </label>
                      <select
                        id="lesson-importance"
                        value={lessonImportance}
                        onChange={(e) =>
                          setLessonImportance(e.target.value as LessonImportance)
                        }
                        className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                      >
                        {LESSON_IMPORTANCES.map((importanceOption) => (
                          <option key={importanceOption} value={importanceOption}>
                            {AR_STRINGS.curriculum.importanceLabels[importanceOption]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-estimated-minutes"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonEstimatedMinutesLabel}
                      </label>
                      <input
                        id="lesson-estimated-minutes"
                        type="number"
                        min={1}
                        max={600}
                        value={lessonEstimatedMinutes}
                        onChange={(e) =>
                          setLessonEstimatedMinutes(e.target.value)
                        }
                        className="rga-input w-full min-h-11 px-4 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-target-date"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonTargetDateLabel}
                      </label>
                      <DateOnlyInput
                        id="lesson-target-date"
                        value={lessonTargetDate}
                        allowClear
                        onChange={(nextDate) => {
                          setLessonTargetDate(nextDate);
                          if (!nextDate.trim()) {
                            setLessonTargetTime('');
                          }
                        }}
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="lesson-target-time"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {AR_STRINGS.curriculum.lessonTargetTimeLabel}
                      </label>
                      <input
                        id="lesson-target-time"
                        type="time"
                        value={lessonTargetTime}
                        disabled={!lessonTargetDate.trim()}
                        onChange={(e) => setLessonTargetTime(e.target.value)}
                        dir="ltr"
                        lang="en"
                        className="rga-input w-full min-h-11 px-4 py-2 disabled:opacity-45 text-sm tabular-nums text-left [unicode-bidi:isolate]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="lesson-notes"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {AR_STRINGS.curriculum.lessonNotesLabel}
                    </label>
                    <input
                      id="lesson-notes"
                      type="text"
                      value={lessonNotes}
                      onChange={(e) => setLessonNotes(e.target.value)}
                      className="rga-input w-full min-h-11 px-4 py-2 text-sm"
                    />
                  </div>

                  {lessonErrors.length > 0 && (
                    <div
                      role="alert"
                      className="rga-surface-muted border-[var(--status-danger-border)] p-4 text-xs text-[var(--status-danger)] space-y-1"
                    >
                      {lessonErrors.map((err) => (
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
                      className="rga-btn-primary min-h-11 px-6 py-2 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 rga-focus-ring"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {editingLessonId
                          ? AR_STRINGS.curriculum.lessonSaveButton
                          : AR_STRINGS.curriculum.lessonAddButton}
                      </span>
                    </button>

                    {editingLessonId && (
                      <button
                        type="button"
                        onClick={resetLessonForm}
                        className="rga-btn-secondary min-h-11 px-4 py-2 text-sm whitespace-nowrap rga-focus-ring"
                      >
                        {AR_STRINGS.common.cancel}
                      </button>
                    )}

                    {lessonNotice && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-success)]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{lessonNotice}</span>
                      </span>
                    )}
                  </div>
                </form>

                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  {selectedSubjectLessons.length === 0 ? (
                    <div className="rga-surface-muted p-4 flex flex-wrap items-center justify-between gap-4">
                      <p className="text-sm text-[var(--text-secondary)]">
                        {AR_STRINGS.curriculum.lessonsEmptyState}
                      </p>
                      <button
                        type="button"
                        onClick={() => lessonTitleInputRef.current?.focus()}
                        className="rga-btn-secondary min-h-10 px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 rga-focus-ring"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{AR_STRINGS.curriculum.lessonEmptyCta}</span>
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                      {selectedSubjectLessons.map((lesson) => {
                        const unit = lesson.unitId
                          ? unitMap.get(lesson.unitId)
                          : undefined;
                        const isDeletingLesson =
                          confirmDeleteLessonId === lesson.id;

                        return (
                          <li key={lesson.id} className="py-4 space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                              <div className="space-y-1 min-w-0">
                                <p className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                                  {getLessonStatusIcon(lesson.status)}
                                  <span>{lesson.title}</span>
                                </p>
                                <p className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                                  <span>
                                    {unit
                                      ? `#${unit.order} ${unit.title}`
                                      : AR_STRINGS.curriculum.lessonNoUnitOption}
                                  </span>
                                  {lesson.importance &&
                                    lesson.importance !== DEFAULT_LESSON_IMPORTANCE && (
                                      <span className="text-[var(--accent-brand)] font-medium">
                                        ·{' '}
                                        {
                                          AR_STRINGS.curriculum.importanceLabels[
                                            lesson.importance
                                          ]
                                        }
                                      </span>
                                    )}
                                  {lesson.targetDate && (
                                    <span dir="ltr">
                                      · {lesson.targetDate}
                                      {lesson.targetTime
                                        ? ` ${lesson.targetTime}`
                                        : ''}
                                    </span>
                                  )}
                                  {lesson.estimatedMinutes !== undefined && (
                                    <span>
                                      · {lesson.estimatedMinutes}{' '}
                                      {AR_STRINGS.common.minutesUnit}
                                    </span>
                                  )}
                                </p>
                                {lesson.notes && (
                                  <p className="text-xs text-[var(--text-secondary)]">
                                    {lesson.notes}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <select
                                  aria-label={`${AR_STRINGS.curriculum.lessonStatusLabel}: ${lesson.title}`}
                                  value={lesson.status}
                                  onChange={(e) =>
                                    void handleChangeLessonStatus(
                                      lesson.id,
                                      e.target.value as LessonStatus,
                                    )
                                  }
                                  className="rga-input min-h-11 px-3 py-1.5 text-xs"
                                >
                                  {LESSON_STATUSES.map((statusOption) => (
                                    <option key={statusOption} value={statusOption}>
                                      {statusOption}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() => handleStartEditLesson(lesson)}
                                  aria-label={`${AR_STRINGS.common.edit} ${lesson.title}`}
                                  className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                                >
                                  <Pencil
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteLessonId(
                                      isDeletingLesson ? null : lesson.id,
                                    )
                                  }
                                  aria-label={`${AR_STRINGS.common.delete} ${lesson.title}`}
                                  className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                                >
                                  <Trash2
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </div>

                            {isDeletingLesson && (
                              <div className="pt-3 border-t border-[var(--status-danger-border)] flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs text-[var(--status-danger)] inline-flex items-center gap-1.5">
                                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span>
                                    {AR_STRINGS.curriculum.lessonDeleteWarning(
                                      lesson.title,
                                    )}
                                  </span>
                                </p>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleConfirmDeleteLesson(lesson.id)
                                    }
                                    className="rga-btn-danger min-h-10 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rga-focus-ring"
                                  >
                                    {AR_STRINGS.common.confirmDelete}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDeleteLessonId(null)
                                    }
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
            </>
          )}
        </section>
      </div>
    </div>
  );
}
