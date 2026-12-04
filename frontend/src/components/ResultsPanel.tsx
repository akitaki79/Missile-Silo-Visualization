import { Dices, ListChecks, Play } from 'lucide-react'
import { RefLink } from '@/components/RefLink'
import { useEffect, useRef, type ReactNode } from 'react'
import { PanelHeader } from '@/components/PanelHeader'
import { MonteCarloCard } from '@/components/results/MonteCarloCard'
import { ResultsCard } from '@/components/results/ResultsCard'
import { type RightView } from '@/components/sections'
import type { RunMode } from '@/components/sidebar/ActionBar'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { BatchApi } from '@/hooks/useBatch'
import type { SimulationApi } from '@/hooks/useSimulation'
import type { SimulatorParamsApi } from '@/hooks/useSimulatorParams'
import { availableWarheads, overallReliability, sskp, tkp } from '@/sim/analytic'

interface ResultsPanelProps {
  sim: SimulatorParamsApi
  simulation: SimulationApi
  batch: BatchApi
  view: RightView
  mode: RunMode
  onModeChange: (mode: RunMode) => void
  /** Monte Carlo: set a larger trial count and run again. */
  onRunMore: (trials: number) => void
  /** Run controls for the current mode; pinned under the mode switch. */
  runControls: ReactNode
}

const DASH = '—'

/**
 * Right panel, two views picked on the rail. Run: choose single or multiple trials at the
 * top, then that mode's run controls and results. Model: assumptions and formulas.
 */
export function ResultsPanel({
  sim,
  simulation,
  batch,
  view,
  mode,
  onModeChange,
  onRunMore,
  runControls,
}: ResultsPanelProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  // Each view and mode starts at its top rather than inheriting the last scroll position.
  useEffect(() => {
    viewportRef.current?.scrollTo({ top: 0 })
  }, [view, mode])

  return (
    <div className="flex h-full flex-col">
      <PanelHeader title={view === 'run' ? 'Run' : 'Model'} />
      {view === 'run' && (
        <>
          <div className="px-5 pt-4">
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={0}
              value={mode}
              aria-label="Run mode"
              onValueChange={(v) => v && onModeChange(v as RunMode)}
              className="w-full"
            >
              <ToggleGroupItem value="single" className={MODE_ITEM}>
                <Play aria-hidden />
                Single trial
              </ToggleGroupItem>
              <ToggleGroupItem value="multi" className={MODE_ITEM}>
                <Dices aria-hidden />
                Multiple trials
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          {runControls}
        </>
      )}
      <ScrollArea className="min-h-0 flex-1" viewportProps={{ ref: viewportRef }}>
        <div className="px-5 pt-4 pb-6">
          {view === 'model' ? (
            <ModelTab sim={sim} />
          ) : mode === 'single' ? (
            <ResultsCard
              simulation={simulation}
              base={sim.summary}
              warheadsPerSilo={sim.values.warheadsPerSilo}
            />
          ) : (
            <MonteCarloCard
              batch={batch}
              warheadsPerSilo={sim.values.warheadsPerSilo}
              baseName={sim.summary?.name ?? ''}
              baseId={sim.summary?.id ?? 'run'}
              onRunMore={onRunMore}
            />
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

// Selected segment drawn on top so its whole border shows.
const MODE_ITEM =
  'relative flex-1 bg-card data-[state=on]:z-10 data-[state=on]:border-maroon data-[state=on]:bg-maroon/8 data-[state=on]:text-maroon'

function ModelTab({ sim }: { sim: SimulatorParamsApi }) {
  const base = sim.summary
  const {
    cepM,
    lethalRadiusM,
    missilesPerVolley,
    volleys,
    deliveryReliability: rDel,
    warheadReliability: rWh,
    warheadsPerSilo,
  } = sim.values
  const { reprogram, attackerKnowsKills } = sim.state.flags

  const rows: [label: string, value: string][] = [
    ['Target base', base?.name ?? DASH],
    ['Silo count', base ? base.siloCount.toLocaleString() : DASH],
    ['Warheads per silo', warheadsPerSilo?.toString() ?? DASH],
    ['CEP', withUnit(cepM, 'm')],
    ['Lethal radius', withUnit(lethalRadiusM, 'm')],
    ['Missiles per volley', missilesPerVolley?.toLocaleString() ?? DASH],
    ['Volleys', volleys?.toString() ?? DASH],
    ['Delivery reliability (R_del)', rDel?.toFixed(2) ?? DASH],
    ['Warhead reliability (R_wh)', rWh?.toFixed(2) ?? DASH],
    [
      'Overall reliability (OAR)',
      rDel !== undefined && rWh !== undefined ? overallReliability(rDel, rWh).toFixed(4) : DASH,
    ],
    ['Reprogramming (within volley)', reprogram ? 'On' : 'Off'],
    ['Damage assessment (between)', attackerKnowsKills ? 'Perfect' : 'None'],
  ]

  const s = cepM && lethalRadiusM ? sskp(lethalRadiusM, cepM) : undefined
  const rel =
    rDel !== undefined && rWh !== undefined
      ? { deliveryReliability: rDel, warheadReliability: rWh, reprogram }
      : undefined
  const t = s !== undefined && rel ? tkp(s, rel) : undefined
  const a =
    missilesPerVolley !== undefined && rel ? availableWarheads(missilesPerVolley, rel) : undefined

  return (
    <div className="grid gap-8">
      <section aria-labelledby="model-assumptions" className="grid gap-3">
        <SubHeading id="model-assumptions" icon={<ListChecks aria-hidden />}>
          Assumptions
        </SubHeading>
        {/* <dl> may only contain <div> groups of <dt>/<dd>, so rules are borders, not <Separator>s. */}
        <dl className="divide-y text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-1.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="truncate text-right font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-2 rounded-lg border bg-muted/60 p-3 font-mono text-xs">
          <p className="font-sans label-muted">
            Reductionist model, <RefLink cite="lawrence2026" />
          </p>
          <p>SSKP = 1 − 0.5^((LR / CEP)²)</p>
          <p className="text-sm font-semibold text-foreground tabular-nums">
            = {s === undefined ? DASH : s.toFixed(4)}
          </p>
          <p>{reprogram ? 'TKP = R_wh · SSKP' : 'TKP = R_del · R_wh · SSKP'}</p>
          <p className="text-sm font-semibold text-foreground tabular-nums">
            = {t === undefined ? DASH : t.toFixed(4)}
          </p>
          <p>Pkill(n) = 1 − (1 − TKP)^n</p>
          <p>x̄ = Σ (1 − Pkill(nᵢ)) + untargeted</p>
          {reprogram && (
            <p className="font-sans text-muted-foreground">
              Reprogramming (<RefLink cite="davisSchilling1973" />
              ): A = N · R_del = <span className="font-mono text-foreground">{a ?? DASH}</span>{' '}
              warheads allocated per volley.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

function SubHeading({ id, icon, children }: { id: string; icon: ReactNode; children: ReactNode }) {
  return (
    <h2
      id={id}
      className="flex items-center gap-2 text-sm font-semibold [&_svg]:size-4 [&_svg]:text-muted-foreground"
    >
      {icon}
      {children}
    </h2>
  )
}

function withUnit(value: number | undefined, unit: string): string {
  return value === undefined ? DASH : `${value.toLocaleString()} ${unit}`
}
