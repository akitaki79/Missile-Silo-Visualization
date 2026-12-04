import type { BatchResult } from '@/sim/batch'
import { REFERENCES } from '@/sim/references'
import { deriveSeed } from '@/sim/rng'
import { ci95 } from '@/lib/montecarlo'
import type { SimState } from '@/sim/types'
import type { BaseSummary } from '@/types'

interface ExportInput {
  sim: SimState
  /** Volleys whose results have been revealed. */
  volleys: number
  base: BaseSummary | undefined
  warheadsPerSilo: number
  prediction: number[] | null
}

/** Per-volley results table. */
export function resultsToCsv({ sim, volleys, warheadsPerSilo, prediction }: ExportInput): string {
  const header = [
    'volley',
    'warheads_allocated',
    'delivery_failures',
    'warhead_failures',
    'detonations',
    'destroyed_this_volley',
    'cumulative_destroyed',
    'surviving_silos',
    'pct_surviving',
    'surviving_warheads',
    'expected_survivors_conditional',
    'reductionist_prediction',
  ]
  const rows = sim.volleys
    .slice(0, volleys)
    .map((v) => [
      v.volley,
      v.warheadsAllocated,
      v.deliveryFailures,
      v.warheadFailures,
      v.detonations,
      v.destroyedThisVolley,
      v.cumulativeDestroyed,
      v.surviving,
      v.pctSurviving.toFixed(2),
      v.surviving * warheadsPerSilo,
      v.expectedSurvivors.toFixed(3),
      prediction?.[v.volley]?.toFixed(3) ?? '',
    ])
  return [header, ...rows].map((r) => r.join(',')).join('\n') + '\n'
}

/** Everything needed to reproduce and audit the run. */
export function resultsToJson({
  sim,
  volleys,
  base,
  warheadsPerSilo,
  prediction,
}: ExportInput): string {
  const shown = sim.volleys.slice(0, volleys)
  const destroyedIn = sim.silos.map(() => null as number | null)
  for (const v of shown)
    v.aliveAfter.forEach((alive, i) => {
      if (!alive && destroyedIn[i] === null) destroyedIn[i] = v.volley
    })

  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      references: Object.values(REFERENCES).map((r) => r.full),
      disclaimer:
        'Illustrates uncertainty under stated assumptions; does not predict real outcomes.',
      base: base && {
        id: base.id,
        name: base.name,
        country: base.country,
        dataStatus: base.dataStatus,
        source: base.source,
      },
      params: sim.params,
      warheadsPerSilo,
      reductionistPrediction: prediction,
      volleys: shown.map(({ allocation, impacts, aliveAfter: _alive, ...stats }) => ({
        ...stats,
        survivingWarheads: stats.surviving * warheadsPerSilo,
        allocation: Object.fromEntries(
          [...allocation].map(([i, n]) => [sim.silos[i]?.id ?? String(i), n]),
        ),
        impacts: impacts?.map((m) => ({
          aimedAt: sim.silos[m.aimIndex]?.id,
          lat: m.lat,
          lon: m.lon,
          dud: m.dud,
          destroyed: m.killed.map((k) => sim.silos[k]?.id),
        })),
      })),
      silos: sim.silos.map((s, i) => ({
        id: s.id,
        lat: s.lat,
        lon: s.lon,
        destroyedInVolley: destroyedIn[i],
      })),
    },
    null,
    2,
  )
}

export function downloadFile(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** A CSV cell: quoted when it contains a comma, quote or newline (RFC 4180). */
function cell(v: string | number): string {
  const t = String(v)
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
const row = (xs: (string | number)[]) => xs.map(cell).join(',')

export interface BatchExportInput {
  result: BatchResult
  baseName: string
  seed: number
  warheadsPerSilo: number
  /** Up-front reductionist prediction, [S, x̄1, x̄2, …]. */
  prediction: number[]
  /** Scenario parameters, written as a header block so the file is self-describing. */
  scenario: Record<string, string | number | boolean>
}

/** Monte Carlo summary: one row per volley (mean, SD, SE, 95% CI, range, prediction). */
export function batchSummaryCsv(x: BatchExportInput): string {
  const meta = Object.entries({ base: x.baseName, trials: x.result.trials, ...x.scenario }).map(
    ([k, v]) => row(['#', k, typeof v === 'boolean' ? String(v) : v]),
  )
  const header = row([
    'volley',
    'mean_surviving_silos',
    'sd',
    'se',
    'ci95_low',
    'ci95_high',
    'min',
    'max',
    'mean_surviving_warheads',
    'reductionist_prediction',
  ])
  const rows = x.result.survivorsByVolley.map((s, i) => {
    const [lo, hi] = ci95(s)
    return row([
      i + 1,
      s.mean.toFixed(4),
      s.sd.toFixed(4),
      s.se.toFixed(4),
      lo.toFixed(4),
      hi.toFixed(4),
      s.min,
      s.max,
      (s.mean * x.warheadsPerSilo).toFixed(4),
      x.prediction[i + 1]?.toFixed(4) ?? '',
    ])
  })
  return [...meta, header, ...rows].join('\n') + '\n'
}

/** Every trial: its seed (re-run it with that seed for the identical draw) and survivors. */
export function batchTrialsCsv(x: BatchExportInput): string {
  const volleys = x.result.survivorsPerTrial.length
  const header = row([
    'trial',
    'seed',
    ...Array.from({ length: volleys }, (_, v) => `surviving_after_volley_${v + 1}`),
  ])
  const lines = [header]
  for (let t = 0; t < x.result.trials; t++) {
    const cols: (string | number)[] = [t + 1, deriveSeed(x.seed, t)]
    for (let v = 0; v < volleys; v++) cols.push(x.result.survivorsPerTrial[v]?.[t] ?? '')
    lines.push(row(cols))
  }
  return lines.join('\n') + '\n'
}
