import {
  Crosshair,
  Eye,
  ListChecks,
  Play,
  Repeat,
  Rocket,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'

/**
 * Panel sections. Shared by the expanded panels (titles + icons) and the
 * collapsed rails (icon buttons that jump to a section).
 */
export interface SectionDef {
  id: string
  title: string
  icon: LucideIcon
}

/** Section headings inside the Setup view (and the Display view's heading). */
export const LEFT_SECTIONS = {
  target: { id: 'section-target', title: 'Target', icon: Crosshair },
  missile: { id: 'section-missile', title: 'Missile', icon: Rocket },
  attack: { id: 'section-attack', title: 'Volleys', icon: Repeat },
  advanced: { id: 'section-advanced', title: 'Advanced', icon: SlidersHorizontal },
  display: { id: 'section-display', title: 'Display', icon: Eye },
} satisfies Record<string, SectionDef>

/** Left rail: set up the strike, or change how the map looks. */
export const LEFT_VIEWS = {
  setup: { id: 'view-setup', title: 'Set up the strike', icon: Crosshair },
  display: { id: 'view-display', title: 'Display', icon: Eye },
} satisfies Record<string, SectionDef>
export type LeftView = keyof typeof LEFT_VIEWS

/** Right rail: run it (single or multiple trials) and see results, or read the model. */
export const RIGHT_VIEWS = {
  run: { id: 'view-run', title: 'Run', icon: Play },
  model: { id: 'view-model', title: 'Model', icon: ListChecks },
} satisfies Record<string, SectionDef>
export type RightView = keyof typeof RIGHT_VIEWS
