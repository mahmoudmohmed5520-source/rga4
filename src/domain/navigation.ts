import {AR_STRINGS} from '@/src/i18n/ar';

export type Phase1SectionId =
  | 'home'
  | 'plan'
  | 'subjects'
  | 'tasks'
  | 'calendar'
  | 'settings';

export interface SectionDefinition {
  id: Phase1SectionId;
  label: string;
  description: string;
  plannedTaskLabel: string;
}

export const PHASE1_SECTIONS: readonly SectionDefinition[] = [
  {
    id: 'home',
    ...AR_STRINGS.sections.home,
  },
  {
    id: 'plan',
    ...AR_STRINGS.sections.plan,
  },
  {
    id: 'subjects',
    ...AR_STRINGS.sections.subjects,
  },
  {
    id: 'tasks',
    ...AR_STRINGS.sections.tasks,
  },
  {
    id: 'calendar',
    ...AR_STRINGS.sections.calendar,
  },
  {
    id: 'settings',
    ...AR_STRINGS.sections.settings,
  },
] as const;

export function getSectionMeta(id: Phase1SectionId): SectionDefinition {
  return PHASE1_SECTIONS.find((section) => section.id === id) ?? PHASE1_SECTIONS[0];
}
