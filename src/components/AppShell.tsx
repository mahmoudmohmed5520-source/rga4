import React, {useEffect, useState} from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  Home,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import {
  getSectionMeta,
  PHASE1_SECTIONS,
  type Phase1SectionId,
} from '@/src/domain/navigation';
import {AR_STRINGS} from '@/src/i18n/ar';

interface AppShellProps {
  activeSection: Phase1SectionId;
  onSelectSection: (section: Phase1SectionId) => void;
  children: React.ReactNode;
}

const SECTION_ICONS: Record<Phase1SectionId, React.ComponentType<{className?: string}>> = {
  home: Home,
  plan: Compass,
  subjects: BookOpen,
  tasks: CheckSquare,
  calendar: CalendarDays,
  settings: Settings,
};

export function AppShell({
  activeSection,
  onSelectSection,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentMeta = getSectionMeta(activeSection);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleNavigate = (sectionId: Phase1SectionId) => {
    onSelectSection(sectionId);
    setMobileMenuOpen(false);
  };

  const primaryActionTarget: Phase1SectionId =
    activeSection === 'subjects' ? 'tasks' : 'subjects';
  const primaryActionLabel =
    activeSection === 'subjects'
      ? AR_STRINGS.nav.quickActionManageTasks
      : AR_STRINGS.nav.quickActionSubjects;

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col lg:flex-row">
      {/* القائمة الجانبية لسطح المكتب (RTL: على اليمين) */}
      <aside
        aria-label={AR_STRINGS.nav.mainNavAria}
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-l border-slate-800/80 bg-[#0E131D]"
      >
        <div className="h-16 px-6 flex items-center border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-lg font-bold tracking-wide text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-md"
          >
            {AR_STRINGS.app.name}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {PHASE1_SECTIONS.map((section) => {
            const Icon = SECTION_ICONS[section.id];
            const isActive = activeSection === section.id;

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => handleNavigate(section.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-11 px-3.5 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{section.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* المحتوى الرئيسي */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* الشريط العلوي: 3 مناطق نظيفة بدون تكدس */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={AR_STRINGS.nav.openMenuAria}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg border border-slate-800 text-slate-200 hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <h1 className="text-base sm:text-lg font-semibold text-slate-50 truncate">
              <span className="lg:hidden">{AR_STRINGS.app.name} · </span>
              {currentMeta.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate(primaryActionTarget)}
            className="min-h-10 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            {primaryActionLabel}
          </button>
        </header>

        {/* درج التنقل على الهواتف */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={AR_STRINGS.nav.mobileMenuAria}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-[#0E131D] border-l border-slate-800 flex flex-col"
            >
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
                <span className="text-base font-bold text-slate-50 whitespace-nowrap">
                  {AR_STRINGS.app.name}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={AR_STRINGS.nav.closeMenuAria}
                  className="w-11 h-11 inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
                {PHASE1_SECTIONS.map((section) => {
                  const Icon = SECTION_ICONS[section.id];
                  const isActive = activeSection === section.id;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleNavigate(section.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-11 px-4 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{section.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
