import { lazy, Suspense, useReducer, useState } from 'react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { AppShell } from '@/components/AppShell'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { StatsStrip, type StatCell } from '@/components/map/StatsStrip'
import { MethodologyDialog } from '@/components/MethodologyDialog'
import { ResultsPanel } from '@/components/ResultsPanel'
import { LEFT_VIEWS, RIGHT_VIEWS, type LeftView, type RightView } from '@/components/sections'
import { SeedButton } from '@/components/SeedButton'
import { Sidebar } from '@/components/Sidebar'
import { ActionBar, type RunMode } from '@/components/sidebar/ActionBar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useBase, useBaseList } from '@/hooks/useBases'
import { useBatch } from '@/hooks/useBatch'
import { usePanelState } from '@/hooks/usePanelState'
import { useSimulation, type DisplayImpact } from '@/hooks/useSimulation'
import { useSimulatorParams } from '@/hooks/useSimulatorParams'

// MapLibre is most of the bundle; load it in its own chunk so the controls render first.
const fmtInt = (n: number) => Math.round(n).toLocaleString()
const NO_IMPACTS: DisplayImpact[] = []

const MapView = lazy(() => import('@/components/map/MapView').then((m) => ({ default: m.MapView })))

export default function App() {
  const baseList = useBaseList()
  const sim = useSimulatorParams(baseList.summaries)
  const { base, loading: baseLoading, error: baseError } = useBase(sim.baseId)
  const simulation = useSimulation(base, sim.params, sim.runKey)
  const batch = useBatch(sim.runKey)
  const panels = usePanelState()
  const [resizeSignal, bumpResize] = useReducer((n: number) => n + 1, 0)
  // Rails pick a view on each side; the Run view also has the single/multiple switch.
  const [leftView, setLeftView] = useState<LeftView>('setup')
  const [rightView, setRightView] = useState<RightView>('run')
  const [runMode, setRunMode] = useState<RunMode>('single')
  const { setOpen } = panels
  // Advanced, lifted so it can open itself when one of its fields is invalid.
  const [advancedOpen, setAdvancedOpen] = useState(false)
  function openDisplay() {
    setLeftView('display')
    setOpen('left', true)
  }

  const { summary } = sim
  const { cepM, lethalRadiusM, volleys, warheadsPerSilo } = sim.values
  const canRun = sim.params !== null && base !== null
  const last = simulation.shown[simulation.shown.length - 1]
  const surviving = last?.surviving ?? summary?.siloCount

  // Map strip: what the current mode shows.
  const singleCells: StatCell[] = [
    { label: 'Mode', value: 'Single trial', secondary: true },
    {
      label: 'Volley',
      value: `${last?.volley ?? '—'} / ${simulation.sim?.params.volleys ?? volleys ?? '—'}`,
    },
    {
      label: 'Surviving',
      value:
        surviving === undefined ? (
          '—'
        ) : (
          <>
            <AnimatedNumber value={surviving} format={fmtInt} /> /{' '}
            {summary?.siloCount.toLocaleString()}
          </>
        ),
    },
    {
      label: 'Warheads',
      value:
        surviving === undefined || warheadsPerSilo === undefined ? (
          '—'
        ) : (
          <AnimatedNumber value={surviving * warheadsPerSilo} format={fmtInt} />
        ),
    },
  ]
  const mcFinal = batch.result?.survivorsByVolley[batch.result.survivorsByVolley.length - 1]
  const batchFinal = mcFinal
  const multiCells: StatCell[] = [
    { label: 'Mode', value: 'Multiple trials', secondary: true },
    {
      label: 'Trials',
      value:
        batch.running && batch.progress
          ? `${batch.progress.done.toLocaleString()}…`
          : (batch.result?.trials.toLocaleString() ?? '—'),
    },
    { label: 'Volleys', value: String(batch.params?.volleys ?? volleys ?? '—') },
    {
      label: 'Mean surviving',
      value: mcFinal ? `${mcFinal.mean.toFixed(1)} ± ${mcFinal.sd.toFixed(1)}` : '—',
    },
  ]

  function handleRunTrials(trials?: number) {
    if (!base || !sim.params || !sim.runKey) return
    if (trials !== undefined) sim.actions.setInput('trials', String(trials))
    batch.run(base, trials === undefined ? sim.params : { ...sim.params, trials }, sim.runKey)
    // Shows live progress, then the result.
    setRightView('run')
    setRunMode('multi')
  }

  // "Show" next to the invalid-fields note: bring the first bad field into view and focus
  // it (the Advanced section opens itself when one of its fields is invalid).
  function showFirstError() {
    // The fields are in the setup panel; on phones only one sheet is open at a time.
    if (!panels.isDesktop) setOpen('right', false)
    setLeftView('setup')
    setOpen('left', true)
    requestAnimationFrame(() => focusFirstError())
  }
  function focusFirstError() {
    const el = document.querySelector<HTMLInputElement>(
      'aside input[aria-invalid="true"], [role=dialog] input[aria-invalid="true"]',
    )
    el?.scrollIntoView({ block: 'center' })
    el?.focus()
  }

  function handleFire() {
    simulation.fire()
    setRightView('run')
    setRunMode('single')
    // On small screens the controls sheet covers the map; close it so the volley is visible.
    if (!panels.isDesktop) setOpen('right', false)
  }

  return (
    <TooltipProvider delayDuration={300}>
      <AppShell
        panels={panels}
        onLayoutChange={bumpResize}
        left={{
          title: 'Controls',
          sections: Object.values(LEFT_VIEWS),
          activeId: LEFT_VIEWS[leftView].id,
          scrollToSection: false,
          onSection: (id) => {
            const key = (Object.keys(LEFT_VIEWS) as LeftView[]).find((k) => LEFT_VIEWS[k].id === id)
            if (key) setLeftView(key)
          },
          content: (
            <Sidebar
              sim={sim}
              summaries={baseList.summaries}
              summariesError={
                baseList.error ?? (baseError && `Couldn’t load this silo field: ${baseError}`)
              }
              view={leftView}
              advanced={{ open: advancedOpen, onOpenChange: setAdvancedOpen }}
              headerActions={
                <>
                  <CopyLinkButton />
                  <MethodologyDialog />
                </>
              }
            />
          ),
        }}
        right={{
          title: 'Run and results',
          sections: Object.values(RIGHT_VIEWS),
          activeId: RIGHT_VIEWS[rightView].id,
          scrollToSection: false,
          onSection: (id) => {
            const key = (Object.keys(RIGHT_VIEWS) as RightView[]).find(
              (k) => RIGHT_VIEWS[k].id === id,
            )
            if (key) setRightView(key)
          },
          railFooter: <SeedButton sim={sim} side="left" />,
          content: (
            <ResultsPanel
              sim={sim}
              simulation={simulation}
              batch={batch}
              view={rightView}
              mode={runMode}
              onModeChange={setRunMode}
              onRunMore={(n) => handleRunTrials(n)}
              runControls={
                <ActionBar
                  simulation={simulation}
                  batch={batch}
                  mode={runMode}
                  canRun={canRun}
                  invalidCount={Object.keys(sim.errors).length}
                  loading={baseLoading}
                  volleys={volleys}
                  trials={{
                    text: sim.inputs.trials,
                    value: sim.values.trials,
                    error: sim.errors.trials,
                    onChange: (v) => sim.actions.setInput('trials', v),
                  }}
                  onFire={handleFire}
                  onClear={simulation.reset}
                  onRunTrials={() => handleRunTrials()}
                  onShowErrors={showFirstError}
                />
              }
            />
          ),
        }}
      >
        <Suspense
          fallback={
            <div className="grid size-full place-items-center bg-muted text-sm text-muted-foreground">
              Loading map…
            </div>
          }
        >
          <MapView
            base={base}
            cepM={cepM}
            options={sim.state.map}
            onOpenDisplay={openDisplay}
            siloStates={runMode === 'single' ? simulation.siloStates : null}
            impacts={runMode === 'single' ? simulation.impacts : NO_IMPACTS}
            runLethalRadiusM={simulation.sim?.params.lethalRadiusM}
            runCepM={simulation.sim?.params.cepM}
            volleysShown={
              runMode === 'single'
                ? simulation.impacts.reduce((m, i) => Math.max(m, i.volley), 0)
                : 0
            }
            resizeSignal={resizeSignal}
          >
            <StatsStrip
              cells={[
                { label: 'Base', value: summary?.name ?? '—', secondary: true },
                { label: 'CEP', value: cepM === undefined ? '—' : `${cepM} m`, secondary: true },
                {
                  label: 'Lethal radius',
                  value: lethalRadiusM === undefined ? '—' : `${lethalRadiusM} m`,
                  secondary: true,
                },
                ...(runMode === 'single' ? singleCells : multiCells),
              ]}
            />
          </MapView>
        </Suspense>
      </AppShell>
      {/* Screen readers: a finished batch replaces the progress bar silently. */}
      <p role="status" aria-live="polite" className="sr-only">
        {batchFinal && batch.result && !batch.running
          ? `${batch.result.trials.toLocaleString()} trials complete. Surviving silos after the last volley: ${batchFinal.mean.toFixed(1)} plus or minus ${batchFinal.sd.toFixed(1)}.`
          : ''}
      </p>
      {/* Screen readers: the map and stat tiles update silently, so announce each volley. */}
      <p role="status" aria-live="polite" className="sr-only">
        {last && summary
          ? `Volley ${last.volley} of ${simulation.totalVolleys}: ${last.destroyedThisVolley.toLocaleString()} silos destroyed, ${last.surviving.toLocaleString()} of ${summary.siloCount.toLocaleString()} surviving.`
          : ''}
      </p>
    </TooltipProvider>
  )
}
