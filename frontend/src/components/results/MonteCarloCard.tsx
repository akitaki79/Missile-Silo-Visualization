import { ChartNoAxesColumn, FileDown, Repeat2, TriangleAlert, X } from 'lucide-react'
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts'
import { Hint } from '@/components/Hint'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { countAxisFormatter } from '@/lib/format'
import type { BatchApi } from '@/hooks/useBatch'
import { LIMITS } from '@/config/defaults'
import { batchSummaryCsv, batchTrialsCsv, downloadFile } from '@/lib/export'
import { ci95, convergence, fmt2, sig } from '@/lib/montecarlo'
import { reductionistPrediction } from '@/sim/analytic'
import { useMemo } from 'react'

const histConfig = {
  count: { label: 'Trials', color: 'var(--viz-1)' },
} satisfies ChartConfig

/** Lawrence (2026)-style batch results: mean ± SD over many trials, plus the distribution. */
const convConfig = {
  mean: { label: 'Running mean', color: 'var(--viz-1)' },
  band: { label: '95% CI', color: 'var(--viz-1)' },
} satisfies ChartConfig

export function MonteCarloCard({
  batch,
  warheadsPerSilo,
  baseName,
  baseId,
  onRunMore,
}: {
  batch: BatchApi
  /** Current value: it only scales the result, so a change shouldn't need a rerun. */
  warheadsPerSilo: number | undefined
  baseName: string
  baseId: string
  /** Rerun with more trials (sets the trial count, then runs). */
  onRunMore: (trials: number) => void
}) {
  const { result, params, siloCount, stale, running, progress } = batch
  const finalTrials = result?.survivorsPerTrial[result.survivorsPerTrial.length - 1]
  const conv = useMemo(
    () =>
      convergence(finalTrials ?? []).map((p) => ({
        ...p,
        band: [p.lo, p.hi] as [number, number],
      })),
    [finalTrials],
  )

  if (running && progress) {
    const pct = progress.total ? (100 * progress.done) / progress.total : 0
    return (
      <Card size="sm" className="gap-3 px-4 py-5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <p className="font-medium">Running trials…</p>
          <p className="text-muted-foreground tabular-nums">
            {progress.done.toLocaleString()} / {progress.total.toLocaleString()}
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Monte Carlo trials"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.done}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div>
          <Button variant="outline" size="sm" onClick={batch.cancel}>
            <X data-icon="inline-start" />
            Cancel
          </Button>
        </div>
      </Card>
    )
  }

  if (!result || !params || siloCount === null) {
    return (
      <Card size="sm" className="items-center py-8 text-center text-muted-foreground">
        <ChartNoAxesColumn className="size-5" aria-hidden />
        <p className="max-w-56 text-xs">
          Repeat the whole campaign many times to see the spread of outcomes.
        </p>
      </Card>
    )
  }

  const final = result.survivorsByVolley[result.survivorsByVolley.length - 1]
  const prediction = reductionistPrediction(params, siloCount)
  const wps = warheadsPerSilo ?? params.warheadsPerSilo
  if (!final) return null

  return (
    <div className="grid gap-4">
      {stale && (
        <p className="flex gap-2 rounded-md bg-maroon/8 p-2 text-xs text-maroon">
          <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          Computed with earlier parameters. Run again to update.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {result.trials.toLocaleString()} trials · {params.volleys} volley
        {params.volleys > 1 ? 's' : ''} · seed {params.seed}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Card size="sm" className="col-span-2 gap-0.5 px-3">
          <p className="label-muted">Surviving silos after volley {params.volleys}</p>
          <p className="text-lg font-bold tabular-nums">
            {final.mean.toFixed(1)}{' '}
            <span className="text-sm font-medium text-muted-foreground">
              ± {final.sd.toFixed(1)} SD
            </span>
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Range {final.min}–{final.max} · reductionist prediction{' '}
            {prediction[params.volleys]?.toFixed(1)}
          </p>
          <p className="flex items-center gap-1 text-xs tabular-nums">
            95% CI of the mean: {fmt2(ci95(final)[0])}–{fmt2(ci95(final)[1])}
            <Hint label="About the confidence interval">
              SD is the spread between trials; the CI is how far the mean could move
            </Hint>
          </p>
        </Card>
        <Card size="sm" className="col-span-2 gap-0.5 px-3">
          <div className="flex items-center gap-1">
            <p className="label-muted">Mean surviving warheads</p>
            <Hint label="About mean surviving warheads">
              Mean surviving silos × {wps} warheads per silo
            </Hint>
          </div>
          <p className="text-lg font-bold tabular-nums">
            {(final.mean * wps).toFixed(1)}{' '}
            <span className="text-sm font-medium text-muted-foreground">
              ± {(final.sd * wps).toFixed(1)} SD
            </span>
          </p>
        </Card>
      </div>

      {params.volleys > 1 && (
        <dl className="grid gap-1 text-xs tabular-nums">
          {result.survivorsByVolley.map((s, i) => (
            <div key={i} className="flex justify-between gap-2">
              <dt className="text-muted-foreground">After volley {i + 1}</dt>
              <dd>
                {s.mean.toFixed(1)} ± {s.sd.toFixed(1)}{' '}
                <span className="text-muted-foreground">
                  (pred. {prediction[i + 1]?.toFixed(1)})
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      <figure className="grid gap-1.5">
        <figcaption className="flex items-center gap-1 text-xs font-semibold">
          Distribution of survivors after volley {params.volleys}
          <Hint label="About this distribution">
            Trials per outcome. Per volley: {result.meanDeliveryFailures.toFixed(1)} boost failures,{' '}
            {result.meanWarheadFailures.toFixed(1)} duds on average
          </Hint>
        </figcaption>
        <ChartContainer config={histConfig} className="aspect-[4/3] w-full">
          <BarChart
            data={result.finalHistogram}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            barCategoryGap={2}
          >
            <CartesianGrid vertical={false} />
            <XAxis dataKey="survivors" tickLine={false} axisLine={false} tickMargin={6} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={40}
              allowDecimals={false}
              tickFormatter={countAxisFormatter(result.trials)}
            />
            <ChartTooltip
              cursor={{ fill: 'var(--muted)' }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const p = payload[0]?.payload as { survivors: number } | undefined
                    return `${p?.survivors ?? ''} silos surviving`
                  }}
                />
              }
            />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>
      </figure>

      {conv.length > 2 && (
        <figure className="grid gap-1.5">
          <figcaption className="flex items-center gap-1 text-xs font-semibold">
            How the mean settles as trials accumulate
            <Hint label="About convergence">
              Running mean of the first n trials, with its 95% CI. Flat and narrow means enough
              trials
            </Hint>
          </figcaption>
          <ChartContainer config={convConfig} className="aspect-[4/3] w-full">
            <ComposedChart data={conv} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="trials"
                type="number"
                scale="log"
                domain={['dataMin', 'dataMax']}
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                ticks={[10, 100, 1000, 10_000, 100_000].filter((t) => t <= result.trials)}
                tickFormatter={countAxisFormatter(100_000)}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={40}
                domain={['auto', 'auto']}
                tickFormatter={sig}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const p = payload[0]?.payload as { trials: number } | undefined
                      return `After ${p?.trials.toLocaleString() ?? ''} trials`
                    }}
                    formatter={(value, name) =>
                      name === 'band' && Array.isArray(value)
                        ? `95% CI ${fmt2(Number(value[0]))}–${fmt2(Number(value[1]))}`
                        : `Mean ${fmt2(Number(value))}`
                    }
                  />
                }
              />
              <Area
                dataKey="band"
                stroke="none"
                fill="var(--color-band)"
                fillOpacity={0.15}
                isAnimationActive={false}
              />
              <Line
                dataKey="mean"
                stroke="var(--color-mean)"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ChartContainer>
        </figure>
      )}

      {result.trials < LIMITS.trials.max && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onRunMore(Math.min(result.trials * 10, LIMITS.trials.max))}
          disabled={running}
        >
          <Repeat2 data-icon="inline-start" />
          Run {Math.min(result.trials * 10, LIMITS.trials.max).toLocaleString()} trials for a
          tighter mean
        </Button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={() => download('summary')}>
          <FileDown data-icon="inline-start" />
          Summary CSV
        </Button>
        <Button variant="outline" size="sm" onClick={() => download('trials')}>
          <FileDown data-icon="inline-start" />
          Every trial CSV
        </Button>
      </div>
    </div>
  )

  function download(kind: 'summary' | 'trials') {
    if (!result || !params) return
    const input = {
      result,
      baseName,
      seed: params.seed,
      warheadsPerSilo: wps,
      prediction,
      scenario: {
        cep_m: params.cepM,
        lethal_radius_m: params.lethalRadiusM,
        missiles_per_volley: params.missilesPerVolley,
        volleys: params.volleys,
        delivery_reliability: params.deliveryReliability,
        warhead_reliability: params.warheadReliability,
        damage_assessment: params.attackerKnowsKills,
        reprogramming: params.reprogram,
        seed: params.seed,
      },
    }
    const stem = `${baseId}-seed${params.seed}-${result.trials}trials`
    if (kind === 'summary') downloadFile(`${stem}-summary.csv`, batchSummaryCsv(input), 'text/csv')
    else downloadFile(`${stem}-trials.csv`, batchTrialsCsv(input), 'text/csv')
  }
}
