import { PanelHeader } from '@/components/PanelHeader'
import { CREDITS } from '@/config/credits'
import { AdvancedSection } from '@/components/sidebar/AdvancedSection'
import { AttackSection } from '@/components/sidebar/AttackSection'
import { DisplaySection } from '@/components/sidebar/DisplaySection'
import { MissileSection } from '@/components/sidebar/MissileSection'
import { TargetSection } from '@/components/sidebar/TargetSection'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import type { SimulatorParamsApi } from '@/hooks/useSimulatorParams'
import { Fragment, type ReactNode } from 'react'
import type { LeftView } from '@/components/sections'
import type { BaseSummary } from '@/types'

interface SidebarProps {
  sim: SimulatorParamsApi
  summaries: BaseSummary[] | null
  summariesError: string | null
  view: LeftView
  /** Extra header buttons (e.g. methodology). */
  headerActions?: ReactNode
  advanced: { open: boolean; onOpenChange: (open: boolean) => void }
}

export function Sidebar({
  sim,
  summaries,
  summariesError,
  view,
  headerActions,
  advanced,
}: SidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title="Counterforce Strike Simulator"
        size="lg"
        actions={headerActions}
        eyebrow={
          <p className="mb-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-maroon uppercase">
            {CREDITS.lab}
          </p>
        }
        subtitle={<Authors />}
      />
      {/* Keyed by view so each view opens at its top. */}
      <ScrollArea key={view} className="min-h-0 flex-1">
        {view === 'setup' ? (
          <>
            <TargetSection sim={sim} summaries={summaries} error={summariesError} />
            <Separator />
            <MissileSection sim={sim} />
            <Separator />
            <AttackSection sim={sim} />
            <Separator />
            <AdvancedSection sim={sim} {...advanced} />
          </>
        ) : (
          <DisplaySection options={sim.state.map} onChange={sim.actions.setMap} />
        )}
      </ScrollArea>
    </div>
  )
}

/** Author names; a line can break only between names, never inside one. */
function Authors() {
  const last = CREDITS.authors.length - 1
  return (
    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
      {CREDITS.authors.map((name, i) => (
        <Fragment key={name}>
          <span className="whitespace-nowrap">
            {name}
            {i < last && (
              <>
                <span className="sr-only">,</span>
                <span aria-hidden className="mx-1.5 text-muted-foreground/50">
                  ·
                </span>
              </>
            )}
          </span>
          {/* Break opportunity between names, without adding a space. */}
          {i < last && <wbr />}
        </Fragment>
      ))}
    </p>
  )
}
