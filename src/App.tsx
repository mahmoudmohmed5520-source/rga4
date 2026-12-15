import {useEffect, useState} from 'react';
import {AlertTriangle, Database, HardDrive, ShieldAlert} from 'lucide-react';
import {AppShell} from '@/src/components/AppShell';
import {CurriculumSection} from '@/src/components/CurriculumSection';
import {WeeklyScheduleSection} from '@/src/components/WeeklyScheduleSection';
import {
  initializeDatabase,
  readCalendarSettingsFromDatabase,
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
        className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2
              id="daily-assistant-heading"
              className="text-base font-semibold text-slate-100"
            >
              {AR_STRINGS.home.dailyAssistantTitle}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-300">
              {AR_STRINGS.home.dailyAssistantEmptyMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="self-start sm:self-center min-h-10 px-4 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {AR_STRINGS.home.startAddSubjects}
          </button>
        </div>
      </section>

      {/* البطاقات الأساسية الخمس المتبقية للمرحلة الأولى (بدون التركيز وبدون مراجعة اليوم) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 2. المهمة الحالية */}
        <section
          aria-labelledby="current-task-heading"
          className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <h2
              id="current-task-heading"
              className="text-base font-semibold text-slate-100"
            >
              {AR_STRINGS.home.currentTaskTitle}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              {AR_STRINGS.home.currentTaskEmpty}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="min-h-10 px-4 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {AR_STRINGS.home.goToTasks}
            </button>
          </div>
        </section>

        {/* 3. تقدم اليوم */}
        <section
          aria-labelledby="today-progress-heading"
          className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-4"
        >
          <h2
            id="today-progress-heading"
            className="text-base font-semibold text-slate-100"
          >
            {AR_STRINGS.home.todayProgressTitle}
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">
                {AR_STRINGS.home.completedTasksCountLabel}
              </p>
              <p className="text-2xl font-bold text-slate-100 tabular-nums">
                0 / 0
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">
                {AR_STRINGS.home.completionRateLabel}
              </p>
              <p className="text-2xl font-bold text-slate-100 tabular-nums">
                0%
              </p>
            </div>
          </div>
        </section>

        {/* 4. المهام الأساسية المتبقية */}
        <section
          aria-labelledby="remaining-tasks-heading"
          className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-2"
        >
          <h2
            id="remaining-tasks-heading"
            className="text-base font-semibold text-slate-100"
          >
            {AR_STRINGS.home.remainingTasksTitle}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            {AR_STRINGS.home.remainingTasksEmpty}
          </p>
        </section>

        {/* 5. التراكمات المهمة */}
        <section
          aria-labelledby="backlog-heading"
          className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-2"
        >
          <h2
            id="backlog-heading"
            className="text-base font-semibold text-slate-100"
          >
            {AR_STRINGS.home.backlogTitle}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            {AR_STRINGS.home.backlogEmpty}
          </p>
        </section>
      </div>

      {/* 6. ملخص الخطة الأسبوعية */}
      <section
        aria-labelledby="weekly-summary-heading"
        className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="space-y-1.5">
          <h2
            id="weekly-summary-heading"
            className="text-base font-semibold text-slate-100"
          >
            {AR_STRINGS.home.weeklySummaryTitle}
          </h2>
          <p className="text-sm text-slate-300 tabular-nums">{weekRangeLabel}</p>
          <p className="text-xs text-slate-400">
            {AR_STRINGS.home.weeklySummarySubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('plan')}
          className="self-start sm:self-center min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          {AR_STRINGS.home.viewStudyPlan}
        </button>
      </section>
    </div>
  );
}

interface SettingsStorageOverviewProps {
  dbStatus: DatabaseInitResult | null;
  storedCalendarSettings: StoredCalendarSettingsReadout | null;
  persistenceReport: StoragePersistenceReport | null;
  isCheckingStorage: boolean;
  onRecheckPersistence: () => void;
  onBackHome: () => void;
}

function getPersistenceStatusLabel(
  report: StoragePersistenceReport | null,
): {label: string; toneClass: string} {
  if (!report) {
    return {
      label: AR_STRINGS.settings.persistenceChecking,
      toneClass: 'text-slate-300',
    };
  }
  switch (report.status) {
    case 'granted':
      return {
        label: AR_STRINGS.settings.persistenceGranted,
        toneClass: 'text-emerald-300',
      };
    case 'denied':
      return {
        label: AR_STRINGS.settings.persistenceDenied,
        toneClass: 'text-amber-300',
      };
    case 'unsupported':
      return {
        label: AR_STRINGS.settings.persistenceUnsupported,
        toneClass: 'text-amber-300',
      };
    case 'error':
      return {
        label: AR_STRINGS.settings.persistenceError,
        toneClass: 'text-rose-300',
      };
  }
}

function SettingsStorageOverview({
  dbStatus,
  storedCalendarSettings,
  persistenceReport,
  isCheckingStorage,
  onRecheckPersistence,
  onBackHome,
}: SettingsStorageOverviewProps) {
  const persistenceMeta = getPersistenceStatusLabel(persistenceReport);
  const storedWeekStartLabel =
    storedCalendarSettings === null
      ? AR_STRINGS.settings.settingLoading
      : storedCalendarSettings.weekStartDay === null
        ? AR_STRINGS.settings.settingNotFound
        : AR_STRINGS.settings.weekStartDayFormatted(
            STANDARD_WEEK_DAYS[storedCalendarSettings.weekStartDay].name,
            storedCalendarSettings.weekStartDay,
          );

  return (
    <div className="space-y-6 max-w-3xl">
      <section
        aria-labelledby="storage-status-heading"
        className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <h2
              id="storage-status-heading"
              className="text-lg font-semibold text-slate-100"
            >
              {AR_STRINGS.settings.storageHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onRecheckPersistence}
            disabled={isCheckingStorage}
            className="min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 disabled:opacity-50 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {isCheckingStorage
              ? AR_STRINGS.settings.checkingPersistence
              : AR_STRINGS.settings.recheckPersistence}
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1">
            <dt className="text-xs text-slate-400">
              {AR_STRINGS.settings.dbStatusLabel}
            </dt>
            <dd
              className={`text-sm font-semibold ${
                dbStatus === null
                  ? 'text-slate-300'
                  : dbStatus.ok
                    ? 'text-emerald-300'
                    : 'text-rose-300'
              }`}
            >
              {dbStatus === null
                ? AR_STRINGS.settings.dbOpening
                : dbStatus.ok
                  ? AR_STRINGS.settings.dbConnected(
                      dbStatus.databaseName,
                      dbStatus.schemaVersion,
                    )
                  : AR_STRINGS.settings.dbOpenFailed}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">
              {AR_STRINGS.settings.persistenceStatusLabel}
            </dt>
            <dd className={`text-sm font-semibold ${persistenceMeta.toneClass}`}>
              {persistenceMeta.label}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">
              {AR_STRINGS.settings.quotaUsageLabel}
            </dt>
            <dd className="text-sm text-slate-200 tabular-nums">
              {persistenceReport
                ? `${formatStorageBytes(persistenceReport.usageBytes)} / ${formatStorageBytes(persistenceReport.quotaBytes)}`
                : AR_STRINGS.settings.calculatingQuota}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">
              {AR_STRINGS.settings.registeredTablesLabel}
            </dt>
            <dd className="text-xs sm:text-sm text-slate-300 font-mono leading-relaxed" dir="ltr">
              {dbStatus?.tableNames.length
                ? dbStatus.tableNames.join(', ')
                : '—'}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">
              {AR_STRINGS.settings.savedTimeZoneLabel}
            </dt>
            <dd
              className="text-sm text-slate-200 font-mono"
              dir={storedCalendarSettings?.timeZone ? 'ltr' : undefined}
            >
              {storedCalendarSettings === null
                ? AR_STRINGS.settings.settingLoading
                : storedCalendarSettings.timeZone ??
                  AR_STRINGS.settings.settingNotFound}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">
              {AR_STRINGS.settings.savedWeekStartLabel}
            </dt>
            <dd className="text-sm text-slate-200">{storedWeekStartLabel}</dd>
          </div>
        </dl>

        {persistenceReport && (
          <p className="text-sm text-slate-300 leading-relaxed pt-2 border-t border-slate-800/70">
            {persistenceReport.message}
          </p>
        )}

        {dbStatus && !dbStatus.ok && dbStatus.errorMessage && (
          <p className="text-sm text-rose-300 leading-relaxed">
            {dbStatus.errorMessage}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-slate-800/80 bg-[#121824] p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <HardDrive className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
          <h3 className="text-base font-semibold text-slate-100">
            {AR_STRINGS.settings.backupSectionTitle}
          </h3>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">
          {AR_STRINGS.settings.backupSectionLead}{' '}
          <code className="font-mono text-slate-300" dir="ltr">
            db.tables
          </code>{' '}
          {AR_STRINGS.settings.backupSectionTail}
        </p>
      </section>

      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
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
    <section className="rounded-xl border border-slate-800/80 bg-[#121824] p-6 sm:p-8 space-y-4 max-w-2xl">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span>{AR_STRINGS.common.phase1SectionLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{meta.plannedTaskLabel}</span>
      </div>
      <h2 className="text-xl font-bold text-slate-50">{meta.label}</h2>
      <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
        {meta.description}
      </p>
      <div className="pt-2">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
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
  const [dbStatus, setDbStatus] = useState<DatabaseInitResult | null>(null);
  const [storedCalendarSettings, setStoredCalendarSettings] =
    useState<StoredCalendarSettingsReadout | null>(null);
  const [persistenceReport, setPersistenceReport] =
    useState<StoragePersistenceReport | null>(null);
  const [isCheckingStorage, setIsCheckingStorage] = useState(false);
  const [dismissedPersistenceAlert, setDismissedPersistenceAlert] =
    useState(false);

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
        const readout = await readCalendarSettingsFromDatabase();
        setStoredCalendarSettings(readout);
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
      <div className="mb-6 pb-4 border-b border-slate-800/70 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span>{AR_STRINGS.topBar.todayLabel}</span>
          <span className="text-slate-200 font-medium">{todayArabic}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-400" dir="ltr">
            {todayCairo}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span>{AR_STRINGS.topBar.currentWeekLabel}</span>
          <span className="text-slate-200 font-medium tabular-nums">
            {weekRangeLabel}
          </span>
        </div>
      </div>

      {dbStatus && !dbStatus.ok && dbStatus.errorMessage && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-rose-200">
                {AR_STRINGS.alerts.dbErrorTitle}
              </p>
              <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
                {dbStatus.errorMessage}
              </p>
            </div>
          </div>
          {activeSection !== 'settings' && (
            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              className="self-start sm:self-center min-h-9 px-3.5 py-1.5 rounded-lg border border-rose-400/40 text-rose-200 hover:bg-rose-500/15 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              {AR_STRINGS.alerts.viewSettingsDetails}
            </button>
          )}
        </div>
      )}

      {shouldShowPersistenceWarning && persistenceReport && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-200">
                {AR_STRINGS.alerts.persistenceWarningTitle}
              </p>
              <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                {persistenceReport.message}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            {activeSection !== 'settings' && (
              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="min-h-9 px-3.5 py-1.5 rounded-lg border border-amber-400/40 text-amber-200 hover:bg-amber-500/15 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {AR_STRINGS.alerts.storageDetailsAction}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissedPersistenceAlert(true)}
              className="min-h-9 px-3 py-1.5 rounded-lg text-amber-200/80 hover:text-amber-100 hover:bg-amber-500/10 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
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
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border border-slate-800 bg-[#121824]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subjectsSubTab === 'curriculum'}
              onClick={() => setSubjectsSubTab('curriculum')}
              className={`min-h-9 px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                subjectsSubTab === 'curriculum'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              {AR_STRINGS.subjectsTabs.curriculumTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subjectsSubTab === 'weeklySchedule'}
              onClick={() => setSubjectsSubTab('weeklySchedule')}
              className={`min-h-9 px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                subjectsSubTab === 'weeklySchedule'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/60'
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
      ) : activeSection === 'settings' ? (
        <SettingsStorageOverview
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
