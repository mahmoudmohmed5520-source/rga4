import {useEffect, useState} from 'react';
import {AlertTriangle, Database, HardDrive, ShieldAlert} from 'lucide-react';
import {AppShell} from '@/src/components/AppShell';
import {
  initializeDatabase,
  type DatabaseInitResult,
} from '@/src/db/database';
import {
  formatStorageBytes,
  requestStoragePersistence,
  type StoragePersistenceReport,
} from '@/src/db/storagePersistence';
import {
  formatArabicDate,
  formatArabicWeekRange,
  getCairoTodayDateOnly,
  getWeekRange,
} from '@/src/domain/cairoCalendar';
import {getSectionMeta, type Phase1SectionId} from '@/src/domain/navigation';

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
              رسالة المساعد اليومية
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-300">
              أهلًا بك في RGA3 — راجع! لسه ما سجلناش مواد أو مهام لحد دلوقتي. أول خطوة نعملها هي إضافة موادك ودروسك علشان نرتب خطة الأسبوع بوضوح من غير ما يتراكم علينا حاجة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="self-start sm:self-center min-h-10 px-4 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            ابدأ بإضافة المواد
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
              المهمة الحالية
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              لا توجد مهمة نشطة حاليًا. عند إضافة مهامك، سيحدد المساعد المهمة الأولى وفق الأولوية.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="min-h-10 px-4 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              الانتقال إلى المهام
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
            تقدم اليوم
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">المهام المكتملة</p>
              <p className="text-2xl font-bold text-slate-100 tabular-nums">
                0 / 0
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">نسبة الإنجاز</p>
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
            المهام الأساسية المتبقية
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            لا توجد مهام متبقية لليوم حتى الآن.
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
            التراكمات المهمة
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            لا توجد دروس أو مهام متراكمة مسجلة حاليًا.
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
            ملخص الخطة الأسبوعية
          </h2>
          <p className="text-sm text-slate-300 tabular-nums">{weekRangeLabel}</p>
          <p className="text-xs text-slate-400">
            الأسبوع الدراسي يبدأ يوم السبت وينتهي يوم الجمعة بتوقيت القاهرة.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('plan')}
          className="self-start sm:self-center min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          عرض الخطة الدراسية
        </button>
      </section>
    </div>
  );
}

interface SettingsStorageOverviewProps {
  dbStatus: DatabaseInitResult | null;
  persistenceReport: StoragePersistenceReport | null;
  isCheckingStorage: boolean;
  onRecheckPersistence: () => void;
  onBackHome: () => void;
}

function getPersistenceStatusLabel(
  report: StoragePersistenceReport | null,
): {label: string; toneClass: string} {
  if (!report) {
    return {label: 'جارٍ الفحص...', toneClass: 'text-slate-300'};
  }
  switch (report.status) {
    case 'granted':
      return {label: 'مُفعّل (محمي)', toneClass: 'text-emerald-300'};
    case 'denied':
      return {label: 'غير مُفعّل (مرفوض من المتصفح)', toneClass: 'text-amber-300'};
    case 'unsupported':
      return {label: 'غير مدعوم في هذا المتصفح', toneClass: 'text-amber-300'};
    case 'error':
      return {label: 'تعذّر التحقق', toneClass: 'text-rose-300'};
  }
}

function SettingsStorageOverview({
  dbStatus,
  persistenceReport,
  isCheckingStorage,
  onRecheckPersistence,
  onBackHome,
}: SettingsStorageOverviewProps) {
  const persistenceMeta = getPersistenceStatusLabel(persistenceReport);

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
              قاعدة البيانات المحلية والتخزين الدائم
            </h2>
          </div>
          <button
            type="button"
            onClick={onRecheckPersistence}
            disabled={isCheckingStorage}
            className="min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 disabled:opacity-50 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {isCheckingStorage ? 'جارٍ الفحص...' : 'إعادة فحص التخزين الدائم'}
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1">
            <dt className="text-xs text-slate-400">حالة قاعدة IndexedDB (Dexie)</dt>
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
                ? 'جارٍ الفتح...'
                : dbStatus.ok
                  ? `متصلة وجاهزة (${dbStatus.databaseName} · الإصدار ${dbStatus.schemaVersion})`
                  : 'تعذّر فتح قاعدة البيانات'}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">حالة التخزين الدائم (navigator.storage.persist)</dt>
            <dd className={`text-sm font-semibold ${persistenceMeta.toneClass}`}>
              {persistenceMeta.label}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">المساحة المستخدمة / المتاحة تقريبًا</dt>
            <dd className="text-sm text-slate-200 tabular-nums">
              {persistenceReport
                ? `${formatStorageBytes(persistenceReport.usageBytes)} / ${formatStorageBytes(persistenceReport.quotaBytes)}`
                : 'جارٍ الحساب...'}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">الجداول المسجلة في db.tables</dt>
            <dd className="text-xs sm:text-sm text-slate-300 font-mono leading-relaxed" dir="ltr">
              {dbStatus?.tableNames.length
                ? dbStatus.tableNames.join(', ')
                : '—'}
            </dd>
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
            النسخ الاحتياطي والاستيراد (JSON)
          </h3>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">
          تم بناء دالة التصدير التلقائي الشاملة عبر <code className="font-mono text-slate-300" dir="ltr">db.tables</code> في طبقة قاعدة البيانات بحيث تشمل أي جداول مستقبلية تلقائيًا دون تعديل. ستُضاف واجهة تنزيل الملف والاستيراد الآمن مع التحقق وحذف البيانات في المهمة 10.
        </p>
      </section>

      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-10 px-4 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          العودة إلى الرئيسية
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
        <span>قسم المرحلة الأولى</span>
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
          العودة إلى الرئيسية
        </button>
      </div>
    </section>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState<Phase1SectionId>('home');
  const [dbStatus, setDbStatus] = useState<DatabaseInitResult | null>(null);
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
    setIsCheckingStorage(false);
  };

  useEffect(() => {
    void runStartupStorageChecks();
  }, []);

  const todayCairo = getCairoTodayDateOnly();
  const currentWeek = getWeekRange(todayCairo);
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
          <span>اليوم (القاهرة):</span>
          <span className="text-slate-200 font-medium">{todayArabic}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-400" dir="ltr">
            {todayCairo}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span>الأسبوع الحالي:</span>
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
                تنبيه قاعدة البيانات المحلية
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
              عرض التفاصيل في الإعدادات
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
                التخزين الدائم غير مُفعّل في المتصفح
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
                تفاصيل التخزين
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissedPersistenceAlert(true)}
              className="min-h-9 px-3 py-1.5 rounded-lg text-amber-200/80 hover:text-amber-100 hover:bg-amber-500/10 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              إخفاء التنبيه
            </button>
          </div>
        </div>
      )}

      {activeSection === 'home' ? (
        <HomeOverview
          onNavigate={setActiveSection}
          weekRangeLabel={weekRangeLabel}
        />
      ) : activeSection === 'settings' ? (
        <SettingsStorageOverview
          dbStatus={dbStatus}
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
