import { useRef } from 'react'
import {
  CircleCheck,
  Dices,
  Eraser,
  FastForward,
  LoaderCircle,
  Play,
  TriangleAlert,
  X,
} from 'lucide-react'
import { UnitInput } from '@/components/UnitInput'
import { Button } from '@/components/ui/button'
import type { BatchApi } from '@/hooks/useBatch'
import type { SimulationApi } from '@/hooks/useSimulation'
import { cn } from '@/lib/utils'

export type RunMode = 'single' | 'multi'

interface ActionBarProps {
  simulation: SimulationApi
  batch: BatchApi
  mode: RunMode
  /** Params valid and base loaded. */
  canRun: boolean
  /** Number of invalid fields (explains why the run buttons are disabled). */
  invalidCount: number
  /** Base data still loading. */
  loading: boolean
  /** Volleys per campaign (current input), shown in both modes. */
  volleys: number | undefined
  trials: { text: string; value: number | undefined; error?: string; onChange: (v: string) => void }
  onFire: () => void
  onClear: () => void
  onRunTrials: () => void
  onShowErrors: () => void
}

/**
 * Run controls for the selected run mode (the switch above them in the Run view).
 * Single trial: one campaign, fired volley by volley (progress squares show which
 * volleys have been fired). Multiple trials: the whole campaign repeated N times.
 * Every button is enabled only when pressing it would do something.
 */
export function ActionBar({
  simulation,
  batch,
  mode,
  canRun,
  invalidCount,
  loading,
  volleys,
  trials,
  onFire,
  onClear,
  onRunTrials,
  onShowErrors,
}: ActionBarProps) {
  const { phase, stale, nextVolley, totalVolleys, shown } = simulation
  const fireLabel = stale
    ? 'Start new run: volley 1'
    : phase === 'idle'
      ? 'Fire volley 1'
      : phase === 'animating'
        ? `Skip animation (volley ${nextVolley - 1})`
        : phase === 'done'
          ? `All ${totalVolleys} volleys fired`
          : `Fire volley ${nextVolley} of ${totalVolleys}`

  const trialsRef = useRef<HTMLButtonElement>(null)
  const trialsCurrent =
    batch.result !== null && !batch.stale && batch.params?.trials === trials.value && !batch.running

  // Volley progress: the run's own count when one exists, else the input.
  const total = stale || phase === 'idle' ? (volleys ?? 0) : totalVolleys
  const fired = stale ? 0 : shown.length

  return (
    <div className="grid gap-3 border-b bg-background px-5 pt-3 pb-4">
      {invalidCount > 0 ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md bg-destructive/8 p-2 text-xs leading-relaxed text-destructive"
        >
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
          <span className="flex-1">
            {invalidCount === 1 ? 'One field needs' : `${invalidCount} fields need`} fixing before
            you can run.
          </span>
          <Button
            variant="link"
            size="xs"
            className="h-auto px-0 text-xs text-destructive"
            onClick={onShowErrors}
          >
            Show
          </Button>
        </p>
      ) : (
        mode === 'single' &&
        stale && (
          <p
            role="status"
            className="flex gap-2 rounded-md bg-maroon/8 p-2 text-xs leading-relaxed text-maroon"
          >
            <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
            Parameters changed since this run started. Firing again starts a new run with them.
          </p>
        )
      )}

      {mode === 'single' ? (
        <>
          <VolleyProgress total={total} fired={fired} />
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button
              size="lg"
              onClick={phase === 'animating' ? simulation.skipAnimation : onFire}
              // Soft: firing the last volley (or animating) disables it while it has focus.
              softDisabled={!canRun || (phase === 'done' && !stale)}
            >
              {phase === 'animating' ? (
                <FastForward data-icon="inline-start" />
              ) : loading ? (
                <LoaderCircle data-icon="inline-start" className="animate-spin" />
              ) : (
                <Play data-icon="inline-start" />
              )}
              {loading ? 'Loading silos…' : fireLabel}
            </Button>
            <Button size="lg" variant="outline" onClick={onClear} softDisabled={phase === 'idle'}>
              <Eraser data-icon="inline-start" />
              Clear run
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,9rem)_1fr] items-end gap-3">
            <UnitInput
              label="Trials"
              inputMode="numeric"
              value={trials.text}
              onChange={trials.onChange}
              error={trials.error}
              hint="How many times the whole campaign is repeated"
            />
            <p className="pb-2 text-sm tabular-nums">
              × {volleys ?? '—'} {volleys === 1 ? 'volley' : 'volleys'} each
            </p>
          </div>
          {batch.error && (
            <p
              role="alert"
              className="flex gap-2 rounded-md bg-destructive/8 p-2 text-xs leading-relaxed text-destructive"
            >
              <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
              Trials failed: {batch.error}
            </p>
          )}
          {/* One trials button across idle / running / up to date, so focus is never lost. */}
          <div className={batch.running ? 'grid grid-cols-[1fr_auto] gap-2' : 'grid'}>
            <Button
              ref={trialsRef}
              size="lg"
              onClick={onRunTrials}
              softDisabled={!canRun || batch.running || trialsCurrent}
            >
              {batch.running ? (
                <LoaderCircle data-icon="inline-start" className="animate-spin" />
              ) : trialsCurrent ? (
                <CircleCheck data-icon="inline-start" />
              ) : (
                <Dices data-icon="inline-start" />
              )}
              {batch.running && batch.progress
                ? `Running… ${batch.progress.done.toLocaleString()} / ${batch.progress.total.toLocaleString()}`
                : trialsCurrent
                  ? `${batch.result?.trials.toLocaleString()} trials up to date`
                  : `Run ${trials.value?.toLocaleString() ?? ''} trials`}
            </Button>
            {batch.running && (
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label="Cancel trials"
                onClick={() => {
                  batch.cancel()
                  // This button disappears; keep keyboard focus on the trials button.
                  trialsRef.current?.focus()
                }}
              >
                <X />
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/** One segment per volley: filled once fired. Text carries the same information. */
function VolleyProgress({ total, fired }: { total: number; fired: number }) {
  return (
    <div className="flex items-center gap-3">
      {/* Segments, not squares: empty squares read as checkboxes. */}
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 w-5 rounded-sm transition-colors duration-300 motion-reduce:transition-none',
              i < fired ? 'bg-maroon' : 'bg-foreground/15',
            )}
          />
        ))}
      </div>
      <p className="text-sm tabular-nums">
        {total === 0
          ? 'No volleys set'
          : `${fired} of ${total} ${total === 1 ? 'volley' : 'volleys'} fired`}
      </p>
    </div>
  )
}
