import {useEffect, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  HardDrive,
  ListTodo,
  Moon,
  Palette,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import {AppShell} from '@/src/components/AppShell';
import {CurriculumSection} from '@/src/components/CurriculumSection';
import {TasksSection} from '@/src/components/TasksSection';
import {WeeklyScheduleSection} from '@/src/components/WeeklyScheduleSection';
import {
  initializeDatabase,
  readCalendarSettingsFromDatabase,
  readThemeSettingFromDatabase,
  saveThemeSettingInDatabase,
  type DatabaseInitResult,
  type StoredCalendarSettingsReadout,
} from '@/src/db/database';
import {
  formatStorageBytes,
  requestStoragePersistence,
  type StoragePersistenceReport,
} from '@/src/db/storagePersistence';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  formatArabicDate,
  formatArabicWeekRange,
  getCairoTodayDateOnly,
  getWeekRange,
  STANDARD_WEEK_DAYS,
} from '@/src/domain/cairoCalendar';
import {getSectionMeta, type Phase1SectionId} from '@/src/domain/navigation';
import {DEFAULT_APP_THEME, type AppTheme} from '@/src/domain/theme';
import {AR_STRINGS} from '@/src/i18n/ar';

interface HomeOverviewProps {
  onNavigate: (section: Phase1SectionId) => void;
  weekRangeLabel: string;
}

function HomeOverview({onNavigate, weekRangeLabel}: HomeOverviewProps) {
  return (
    <div className="space-y-6">
      {/* 1. رسالة المساعد اليومية */}
      <section
        aria-labelledby="daily-assistant-heading"
        className="rga-card-featured p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Sparkles
                className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
                aria-hidden="true"
              />
              <h2
                id="daily-assistant-heading"
                className="text-xl text-[var(--text-primary)]"
              >
                {AR_STRINGS.home.dailyAssistantTitle}
              </h2>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
              {AR_STRINGS.home.dailyAssistantEmptyMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="rga-btn-primary self-start sm:self-center min-h-11 px-6 py-2 text-sm font-semibold whitespace-nowrap shrink-0 rga-focus-ring inline-flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{AR_STRINGS.home.startAddSubjects}</span>
          </button>
        </div>
      </section>

      {/* البطاقات الأساسية الخمس المتبقية للمرحلة الأولى (بدون التركيز وبدون مراجعة اليوم) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 2. المهمة الحالية */}
        <section
          aria-labelledby="current-task-heading"
          className="rga-card p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Target
                className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
                aria-hidden="true"
              />
              <h2
                id="current-task-heading"
                className="text-lg text-[var(--text-primary)]"
              >
                {AR_STRINGS.home.currentTaskTitle}
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {AR_STRINGS.home.currentTaskEmpty}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="rga-btn-secondary min-h-11 px-4 py-2 text-sm font-medium whitespace-nowrap rga-focus-ring inline-flex items-center gap-2"
            >
              <ListTodo className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{AR_STRINGS.home.goToTasks}</span>
            </button>
          </div>
        </section>

        {/* 3. تقدم اليوم */}
        <section
          aria-labelledby="today-progress-heading"
          className="rga-card p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="w-5 h-5 text-[var(--status-success)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="today-progress-heading"
              className="text-lg text-[var(--text-primary)]"
            >
              {AR_STRINGS.home.todayProgressTitle}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rga-surface-muted p-4 space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">
                {AR_STRINGS.home.completedTasksCountLabel}
              </p>
              <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                0 / 0
              </p>
            </div>
            <div className="rga-surface-muted p-4 space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">
                {AR_STRINGS.home.completionRateLabel}
              </p>
              <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                0%
              </p>
            </div>
          </div>
        </section>

        {/* 4. المهام الأساسية المتبقية */}
        <section
          aria-labelledby="remaining-tasks-heading"
          className="rga-card p-6 space-y-2"
        >
          <div className="flex items-center gap-2">
            <Clock
              className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="remaining-tasks-heading"
              className="text-lg text-[var(--text-primary)]"
            >
              {AR_STRINGS.home.remainingTasksTitle}
            </h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {AR_STRINGS.home.remainingTasksEmpty}
          </p>
        </section>

        {/* 5. التراكمات المهمة */}
        <section
          aria-labelledby="backlog-heading"
          className="rga-card p-6 space-y-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="w-5 h-5 text-[var(--status-success)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="backlog-heading"
              className="text-lg text-[var(--text-primary)]"
            >
              {AR_STRINGS.home.backlogTitle}
            </h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {AR_STRINGS.home.backlogEmpty}
          </p>
        </section>
      </div>

      {/* 6. ملخص الخطة الأسبوعية */}
      <section
        aria-labelledby="weekly-summary-heading"
        className="rga-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Compass
              className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="weekly-summary-heading"
              className="text-lg text-[var(--text-primary)]"
            >
              {AR_STRINGS.home.weeklySummaryTitle}
            </h2>
          </div>
          <p className="text-sm text-[var(--text-primary)] font-medium tabular-nums">
            {weekRangeLabel}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {AR_STRINGS.home.weeklySummarySubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('plan')}
          className="rga-btn-secondary self-start sm:self-center min-h-11 px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 rga-focus-ring"
        >
          {AR_STRINGS.home.viewStudyPlan}
        </button>
      </section>
    </div>
  );
}

interface SettingsStorageOverviewProps {
  theme: AppTheme;
  themeSavedNotice: boolean;
  onSelectTheme: (nextTheme: AppTheme) => void;
  dbStatus: DatabaseInitResult | null;
  storedCalendarSettings: StoredCalendarSettingsReadout | null;
  persistenceReport: StoragePersistenceReport | null;
  isCheckingStorage: boolean;
  onRecheckPersistence: () => void;
  onBackHome: () => void;
}

function getPersistenceStatusMeta(
  report: StoragePersistenceReport | null,
): {
  label: string;
  textClass: string;
  Icon: typeof ShieldCheck;
} {
  if (!report) {
    return {
      label: AR_STRINGS.settings.persistenceChecking,
      textClass: 'text-[var(--text-secondary)]',
      Icon: Clock,
    };
  }
  switch (report.status) {
    case 'granted':
      return {
        label: AR_STRINGS.settings.persistenceGranted,
        textClass: 'text-[var(--status-success)]',
        Icon: ShieldCheck,
      };
    case 'denied':
      return {
        label: AR_STRINGS.settings.persistenceDenied,
        textClass: 'text-[var(--status-warning)]',
        Icon: AlertTriangle,
      };
    case 'unsupported':
      return {
        label: AR_STRINGS.settings.persistenceUnsupported,
        textClass: 'text-[var(--status-warning)]',
        Icon: AlertTriangle,
      };
    case 'error':
      return {
        label: AR_STRINGS.settings.persistenceError,
        textClass: 'text-[var(--status-danger)]',
        Icon: ShieldAlert,
      };
  }
}

function SettingsStorageOverview({
  theme,
  themeSavedNotice,
  onSelectTheme,
  dbStatus,
  storedCalendarSettings,
  persistenceReport,
  isCheckingStorage,
  onRecheckPersistence,
  onBackHome,
}: SettingsStorageOverviewProps) {
  const persistenceMeta = getPersistenceStatusMeta(persistenceReport);
  const PersistenceIcon = persistenceMeta.Icon;

  const storedWeekStartLabel =
    storedCalendarSettings === null
      ? AR_STRINGS.settings.settingLoading
      : storedCalendarSettings.weekStartDay === null
        ? AR_STRINGS.settings.settingNotFound
        : AR_STRINGS.settings.weekStartDayFormatted(
            STANDARD_WEEK_DAYS[storedCalendarSettings.weekStartDay].name,
            storedCalendarSettings.weekStartDay,
          );

  const currentThemeName =
    theme === 'dark'
      ? AR_STRINGS.settings.themeDarkOption
      : AR_STRINGS.settings.themeLightOption;

  return (
    <div className="space-y-6 max-w-3xl">
      {/* بطاقة اختيار المظهر (غامق / فاتح) */}
      <section
        aria-labelledby="appearance-heading"
        className="rga-card p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <Palette
            className="w-5 h-5 text-[var(--accent-brand)] shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2
              id="appearance-heading"
              className="text-xl text-[var(--text-primary)]"
            >
              {AR_STRINGS.settings.appearanceHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {AR_STRINGS.settings.appearanceSubtitle}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            {AR_STRINGS.settings.themeLabel}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onSelectTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-12 px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-sm font-semibold transition-colors rga-focus-ring ${
                theme === 'dark'
                  ? 'bg-[var(--bg-active-soft)] border-[var(--accent-brand)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{AR_STRINGS.settings.themeDarkOption}</span>
              </span>
              {theme === 'dark' && (
                <CheckCircle2
                  className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTheme('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-12 px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-sm font-semibold transition-colors rga-focus-ring ${
                theme === 'light'
                  ? 'bg-[var(--bg-active-soft)] border-[var(--accent-brand)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{AR_STRINGS.settings.themeLightOption}</span>
              </span>
              {theme === 'light' && (
                <CheckCircle2
                  className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs sm:text-sm">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{AR_STRINGS.settings.themeCurrentLabel}</span>
            <strong className="text-[var(--text-primary)] font-semibold">
              {currentThemeName}
            </strong>
          </span>

          {themeSavedNotice && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--status-success)]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{AR_STRINGS.settings.themeSavedNotice}</span>
            </span>
          )}
        </div>
      </section>

      {/* بطاقة قاعدة البيانات والتخزين الدائم */}
      <section
        aria-labelledby="storage-status-heading"
        className="rga-card p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Database
              className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="storage-status-heading"
              className="text-xl text-[var(--text-primary)]"
            >
              {AR_STRINGS.settings.storageHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onRecheckPersistence}
            disabled={isCheckingStorage}
            className="rga-btn-secondary min-h-11 px-4 py-2 disabled:opacity-50 text-sm font-medium whitespace-nowrap shrink-0 rga-focus-ring"
          >
            {isCheckingStorage
              ? AR_STRINGS.settings.checkingPersistence
              : AR_STRINGS.settings.recheckPersistence}
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rga-surface-muted p-4 space-y-1.5">
            <dt className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.settings.dbStatusLabel}
            </dt>
            <dd
              className={`text-sm font-semibold inline-flex items-center gap-2 ${
                dbStatus === null
                  ? 'text-[var(--text-secondary)]'
                  : dbStatus.ok
                    ? 'text-[var(--status-success)]'
                    : 'text-[var(--status-danger)]'
              }`}
            >
              {dbStatus === null ? (
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : dbStatus.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {dbStatus === null
                  ? AR_STRINGS.settings.dbOpening
                  : dbStatus.ok
                    ? AR_STRINGS.settings.dbConnected(
                        dbStatus.databaseName,
                        dbStatus.schemaVersion,
                      )
                    : AR_STRINGS.settings.dbOpenFailed}
              </span>
            </dd>
          </div>

          <div className="rga-surface-muted p-4 space-y-1.5">
            <dt className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.settings.persistenceStatusLabel}
            </dt>
            <dd
              className={`text-sm font-semibold inline-flex items-center gap-2 ${persistenceMeta.textClass}`}
            >
              <PersistenceIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{persistenceMeta.label}</span>
            </dd>
          </div>

          <div className="rga-surface-muted p-4 space-y-1.5">
            <dt className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.settings.quotaUsageLabel}
            </dt>
            <dd className="text-sm text-[var(--text-primary)] font-medium tabular-nums">
              {persistenceReport
                ? `${formatStorageBytes(persistenceReport.usageBytes)} / ${formatStorageBytes(persistenceReport.quotaBytes)}`
                : AR_STRINGS.settings.calculatingQuota}
            </dd>
          </div>

          <div className="rga-surface-muted p-4 space-y-1.5">
            <dt className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.settings.registeredTablesLabel}
            </dt>
            <dd
              className="text-xs sm:text-sm text-[var(--text-secondary)] font-mono leading-relaxed"
              dir="ltr"
            >
              {dbStatus?.tableNames.length
                ? dbStatus.tableNames.join(', ')
                : '—'}
            </dd>
          </div>

          <div className="rga-surface-muted p-4 space-y-1.5">
            <dt className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.settings.savedTimeZoneLabel}
            </dt>
            <dd
              className="text-sm text-[var(--text-primary)] font-mono"
              dir={storedCalendarSettings?.timeZone ? 'ltr' : undefined}
            >
              {storedCalendarSettings === null
                ? AR_STRINGS.settings.settingLoading
                : (storedCalendarSettings.timeZone ??
                  AR_STRINGS.settings.settingNotFound)}
            </dd>
          </div>

          <div className="rga-surface-muted p-4 space-y-1.5">
            <dt className="text-xs text-[var(--text-secondary)]">
              {AR_STRINGS.settings.savedWeekStartLabel}
            </dt>
            <dd className="text-sm text-[var(--text-primary)]">
              {storedWeekStartLabel}
            </dd>
          </div>
        </dl>

        {persistenceReport && (
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed pt-4 border-t border-[var(--border-subtle)] flex items-start gap-2">
            <PersistenceIcon
              className="w-4 h-4 shrink-0 mt-1"
              aria-hidden="true"
            />
            <span>{persistenceReport.message}</span>
          </p>
        )}

        {dbStatus && !dbStatus.ok && dbStatus.errorMessage && (
          <p className="text-sm text-[var(--status-danger)] leading-relaxed flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
            <span>{dbStatus.errorMessage}</span>
          </p>
        )}
      </section>

      <section className="rga-card p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <HardDrive
            className="w-5 h-5 text-[var(--accent-brand)] shrink-0"
            aria-hidden="true"
          />
          <h3 className="text-lg text-[var(--text-primary)]">
            {AR_STRINGS.settings.backupSectionTitle}
          </h3>
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {AR_STRINGS.settings.backupSectionLead}{' '}
          <code
            className="font-mono text-[var(--text-primary)] font-semibold"
            dir="ltr"
          >
            db.tables
          </code>{' '}
          {AR_STRINGS.settings.backupSectionTail}
        </p>
      </section>

      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="rga-btn-secondary min-h-11 px-4 py-2 text-sm font-medium whitespace-nowrap rga-focus-ring"
        >
          {AR_STRINGS.common.backToHome}
        </button>
      </div>
    </div>
  );
}

interface SectionPlaceholderProps {
  sectionId: Phase1SectionId;
  onBackHome: () => void;
}

function SectionPlaceholder({sectionId, onBackHome}: SectionPlaceholderProps) {
  const meta = getSectionMeta(sectionId);

  return (
    <section className="rga-card-featured p-6 sm:p-8 space-y-4 max-w-2xl">
      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{AR_STRINGS.common.phase1SectionLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{meta.plannedTaskLabel}</span>
      </div>
      <h2 className="text-2xl text-[var(--text-primary)]">{meta.label}</h2>
      <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
        {meta.description}
      </p>
      <div className="pt-2">
        <button
          type="button"
          onClick={onBackHome}
          className="rga-btn-primary min-h-11 px-6 py-2 text-sm font-semibold whitespace-nowrap rga-focus-ring"
        >
          {AR_STRINGS.common.backToHome}
        </button>
      </div>
    </section>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState<Phase1SectionId>('home');
  const [subjectsSubTab, setSubjectsSubTab] = useState<
    'curriculum' | 'weeklySchedule'
  >('curriculum');
  const [theme, setTheme] = useState<AppTheme>(DEFAULT_APP_THEME);
  const [themeSavedNotice, setThemeSavedNotice] = useState(false);
  const [dbStatus, setDbStatus] = useState<DatabaseInitResult | null>(null);
  const [storedCalendarSettings, setStoredCalendarSettings] =
    useState<StoredCalendarSettingsReadout | null>(null);
  const [persistenceReport, setPersistenceReport] =
    useState<StoragePersistenceReport | null>(null);
  const [isCheckingStorage, setIsCheckingStorage] = useState(false);
  const [dismissedPersistenceAlert, setDismissedPersistenceAlert] =
    useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = theme;
  }, [theme]);

  const runStartupStorageChecks = async () => {
    setIsCheckingStorage(true);
    const [dbInit, persistReport] = await Promise.all([
      initializeDatabase(),
      requestStoragePersistence(),
    ]);
    setDbStatus(dbInit);
    setPersistenceReport(persistReport);

    if (dbInit.ok) {
      try {
        const [calendarReadout, storedTheme] = await Promise.all([
          readCalendarSettingsFromDatabase(),
          readThemeSettingFromDatabase(),
        ]);
        setStoredCalendarSettings(calendarReadout);
        setTheme(storedTheme);
      } catch {
        setStoredCalendarSettings({timeZone: null, weekStartDay: null});
      }
    } else {
      setStoredCalendarSettings({timeZone: null, weekStartDay: null});
    }

    setIsCheckingStorage(false);
  };

  useEffect(() => {
    void runStartupStorageChecks();
  }, []);

  const handleSelectTheme = async (nextTheme: AppTheme) => {
    setTheme(nextTheme);
    setThemeSavedNotice(false);
    try {
      await saveThemeSettingInDatabase(nextTheme);
      setThemeSavedNotice(true);
    } catch {
      // في حال فشل التخزين لأي سبب طارئ تظل الواجهة مستجيبة دون تعطل
    }
  };

  const activeTimeZone = storedCalendarSettings?.timeZone ?? DEFAULT_TIME_ZONE;
  const activeWeekStartDay =
    storedCalendarSettings?.weekStartDay ?? DEFAULT_WEEK_START_DAY;
  const todayCairo = getCairoTodayDateOnly(new Date(), activeTimeZone);
  const currentWeek = getWeekRange(todayCairo, activeWeekStartDay);
  const todayArabic = formatArabicDate(todayCairo);
  const weekRangeLabel = formatArabicWeekRange(
    currentWeek.start,
    currentWeek.end,
  );

  const shouldShowPersistenceWarning =
    !dismissedPersistenceAlert &&
    persistenceReport !== null &&
    !persistenceReport.persisted;

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
    >
      <div className="mb-6 rounded-2xl bg-[var(--bg-section)] border border-[var(--border-subtle)] px-4 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs sm:text-sm text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar
            className="w-4 h-4 text-[var(--accent-brand)] shrink-0"
            aria-hidden="true"
          />
          <span>{AR_STRINGS.topBar.todayLabel}</span>
          <span className="text-[var(--text-primary)] font-semibold">
            {todayArabic}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className="font-mono tabular-nums text-[var(--text-secondary)]"
            dir="ltr"
          >
            {todayCairo}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span>{AR_STRINGS.topBar.currentWeekLabel}</span>
          <span className="text-[var(--text-primary)] font-semibold tabular-nums">
            {weekRangeLabel}
          </span>
        </div>
      </div>

      {dbStatus && !dbStatus.ok && dbStatus.errorMessage && (
        <div
          role="alert"
          className="mb-6 rga-card p-4 border-[var(--status-danger-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="w-5 h-5 text-[var(--status-danger)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--status-danger)]">
                {AR_STRINGS.alerts.dbErrorTitle}
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                {dbStatus.errorMessage}
              </p>
            </div>
          </div>
          {activeSection !== 'settings' && (
            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              className="rga-btn-danger self-start sm:self-center min-h-10 px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 rga-focus-ring"
            >
              {AR_STRINGS.alerts.viewSettingsDetails}
            </button>
          )}
        </div>
      )}

      {shouldShowPersistenceWarning && persistenceReport && (
        <div
          role="status"
          className="mb-6 rga-card p-4 border-[var(--status-warning-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 text-[var(--status-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--status-warning)]">
                {AR_STRINGS.alerts.persistenceWarningTitle}
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {persistenceReport.message}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            {activeSection !== 'settings' && (
              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="rga-btn-secondary min-h-10 px-4 py-2 text-xs font-medium whitespace-nowrap rga-focus-ring"
              >
                {AR_STRINGS.alerts.storageDetailsAction}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissedPersistenceAlert(true)}
              className="min-h-10 px-3 py-2 rounded-2xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] text-xs font-medium transition-colors whitespace-nowrap rga-focus-ring"
            >
              {AR_STRINGS.alerts.dismissAlert}
            </button>
          </div>
        </div>
      )}

      {activeSection === 'home' ? (
        <HomeOverview
          onNavigate={setActiveSection}
          weekRangeLabel={weekRangeLabel}
        />
      ) : activeSection === 'subjects' ? (
        <div className="space-y-6">
          <div
            role="tablist"
            aria-label={AR_STRINGS.subjectsTabs.tabListAria}
            className="rga-card inline-flex flex-wrap items-center gap-2 p-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subjectsSubTab === 'curriculum'}
              onClick={() => setSubjectsSubTab('curriculum')}
              className={`min-h-11 px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 rga-focus-ring ${
                subjectsSubTab === 'curriculum'
                  ? 'bg-[var(--bg-active-soft)] text-[var(--accent-brand)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent'
              }`}
            >
              {AR_STRINGS.subjectsTabs.curriculumTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subjectsSubTab === 'weeklySchedule'}
              onClick={() => setSubjectsSubTab('weeklySchedule')}
              className={`min-h-11 px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 rga-focus-ring ${
                subjectsSubTab === 'weeklySchedule'
                  ? 'bg-[var(--bg-active-soft)] text-[var(--accent-brand)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent'
              }`}
            >
              {AR_STRINGS.subjectsTabs.weeklyScheduleTab}
            </button>
          </div>

          {subjectsSubTab === 'curriculum' ? (
            <CurriculumSection />
          ) : (
            <WeeklyScheduleSection />
          )}
        </div>
      ) : activeSection === 'tasks' ? (
        <TasksSection />
      ) : activeSection === 'settings' ? (
        <SettingsStorageOverview
          theme={theme}
          themeSavedNotice={themeSavedNotice}
          onSelectTheme={(nextTheme) => void handleSelectTheme(nextTheme)}
          dbStatus={dbStatus}
          storedCalendarSettings={storedCalendarSettings}
          persistenceReport={persistenceReport}
          isCheckingStorage={isCheckingStorage}
          onRecheckPersistence={() => {
            setDismissedPersistenceAlert(false);
            void runStartupStorageChecks();
          }}
          onBackHome={() => setActiveSection('home')}
        />
      ) : (
        <SectionPlaceholder
          sectionId={activeSection}
          onBackHome={() => setActiveSection('home')}
        />
      )}
    </AppShell>
  );
}
