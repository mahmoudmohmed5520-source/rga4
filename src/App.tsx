import {useState} from 'react';
import {AppShell} from '@/src/components/AppShell';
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
  const todayCairo = getCairoTodayDateOnly();
  const currentWeek = getWeekRange(todayCairo);
  const todayArabic = formatArabicDate(todayCairo);
  const weekRangeLabel = formatArabicWeekRange(
    currentWeek.start,
    currentWeek.end,
  );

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

      {activeSection === 'home' ? (
        <HomeOverview
          onNavigate={setActiveSection}
          weekRangeLabel={weekRangeLabel}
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
