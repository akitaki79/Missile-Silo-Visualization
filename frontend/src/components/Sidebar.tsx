import { PanelHeader } from '@/components/PanelHeader'
import { AdvancedSection } from '@/components/sidebar/AdvancedSection'
import { AttackSection } from '@/components/sidebar/AttackSection'
import { DisplaySection } from '@/components/sidebar/DisplaySection'
import { MissileSection } from '@/components/sidebar/MissileSection'
import { TargetSection } from '@/components/sidebar/TargetSection'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import type { SimulatorParamsApi } from '@/hooks/useSimulatorParams'
import type { ReactNode } from 'react'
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
      <PanelHeader title="Counterforce Strike Simulator" size="lg" actions={headerActions} />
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
