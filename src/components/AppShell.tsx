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

const SECTION_ICONS: Record<
  Phase1SectionId,
  React.ComponentType<{className?: string}>
> = {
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
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* القائمة الجانبية الثابتة لسطح المكتب (RTL: مثبتة على اليمين) */}
      <aside
        aria-label={AR_STRINGS.nav.mainNavAria}
        className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:right-0 lg:w-64 lg:z-30 border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)]"
      >
        <div className="h-16 px-6 flex items-center border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="inline-flex items-center gap-2.5 font-heading text-2xl text-[var(--accent-brand)] whitespace-nowrap shrink-0 rounded-2xl px-2 py-1 rga-focus-ring"
          >
            <span
              className="w-1.5 h-6 rounded-full bg-[var(--brand-burgundy)] shrink-0"
              aria-hidden="true"
            />
            <span>{AR_STRINGS.app.name}</span>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {PHASE1_SECTIONS.map((section) => {
            const Icon = SECTION_ICONS[section.id];
            const isActive = activeSection === section.id;

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => handleNavigate(section.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-11 px-4 py-2 rounded-2xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap rga-focus-ring ${
                  isActive
                    ? 'bg-[var(--bg-active-soft)] text-[var(--accent-brand)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{section.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* منطقة المحتوى الرئيسية مع هامش مطابق لعرض الشريط الجانبي الثابت على سطح المكتب */}
      <div className="min-h-screen flex flex-col lg:pr-64">
        {/* الشريط العلوي الهادئ */}
        <header className="sticky top-0 z-20 h-12 sm:h-16 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={AR_STRINGS.nav.openMenuAria}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rga-focus-ring shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <h1 className="text-xl sm:text-2xl text-[var(--text-primary)] truncate leading-none pt-0.5">
              {currentMeta.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate(primaryActionTarget)}
            className="rga-btn-primary min-h-10 px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 rga-focus-ring"
          >
            {primaryActionLabel}
          </button>
        </header>

        {/* درج التنقل على الهواتف (يُغلق بزر Escape أو بالنقر خارج الدرج) */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/65"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={AR_STRINGS.nav.mobileMenuAria}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-subtle)] flex flex-col"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
                <span className="inline-flex items-center gap-2 font-heading text-xl text-[var(--accent-brand)] whitespace-nowrap">
                  <span
                    className="w-1.5 h-5 rounded-full bg-[var(--brand-burgundy)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{AR_STRINGS.app.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={AR_STRINGS.nav.closeMenuAria}
                  className="w-11 h-11 inline-flex items-center justify-center rounded-2xl text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rga-focus-ring"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {PHASE1_SECTIONS.map((section) => {
                  const Icon = SECTION_ICONS[section.id];
                  const isActive = activeSection === section.id;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleNavigate(section.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-11 px-4 py-2 rounded-2xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap rga-focus-ring ${
                        isActive
                          ? 'bg-[var(--bg-active-soft)] text-[var(--accent-brand)] border border-[var(--border-strong)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-transparent'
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

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* شريط التنقل السفلي الثابت على الهواتف */}
      <nav
        aria-label={AR_STRINGS.nav.mobileNavAria}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/95 backdrop-blur-sm px-2 flex items-center"
      >
        <div className="w-full grid grid-cols-6 gap-1">
          {PHASE1_SECTIONS.map((section) => {
            const Icon = SECTION_ICONS[section.id];
            const isActive = activeSection === section.id;
            const shortLabel = AR_STRINGS.nav.mobileLabels[section.id];

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => handleNavigate(section.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={section.label}
                className={`min-h-11 px-1 py-1 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors rga-focus-ring ${
                  isActive
                    ? 'bg-[var(--bg-active-soft)] text-[var(--accent-brand)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full leading-none">
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
