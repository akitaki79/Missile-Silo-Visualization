/**
 * Precision of a Monte Carlo estimate. The spread of outcomes (SD) is a property of the
 * scenario; the uncertainty of the MEAN shrinks with more trials:
 *   SE = SD / √n,   95% CI ≈ mean ± 1.96·SE
 * so 100× more trials makes the interval 10× narrower.
 */
import type { SummaryStats } from '@/sim/batch'

export const Z95 = 1.959964

/** 95% CI of the mean. Clamped at 0: every quantity here is a count of silos. */
export function ci95(s: Pick<SummaryStats, 'mean' | 'se'>): [lo: number, hi: number] {
  return [Math.max(0, s.mean - Z95 * s.se), s.mean + Z95 * s.se]
}

/** Two decimals without a "-0.00". */
export function fmt2(x: number): string {
  return (Math.abs(x) < 0.005 ? 0 : x).toFixed(2)
}

const sig3 = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 })
/** Axis ticks that stay distinct for small values (0.001, 0.002 …) and large ones. */
export function sig(x: number): string {
  return sig3.format(Math.abs(x) < 1e-9 ? 0 : x)
}

export interface ConvergencePoint {
  trials: number
  mean: number
  lo: number
  hi: number
}

/**
 * Running mean and its 95% CI after the first n trials, at about `points` log-spaced n
 * (from 10, or fewer if there are fewer trials). O(trials) via running sums.
 */
export function convergence(xs: readonly number[], points = 40): ConvergencePoint[] {
  const total = xs.length
  if (total < 2) return []
  const first = Math.min(10, total)
  const marks = new Set<number>([first, total])
  const steps = Math.max(1, points - 1)
  for (let i = 0; i <= steps; i++) {
    const n = Math.round(first * (total / first) ** (i / steps))
    if (n >= 2) marks.add(Math.min(total, n))
  }
  const want = [...marks].sort((a, b) => a - b)
  const out: ConvergencePoint[] = []
  let sum = 0
  let sumSq = 0
  let k = 0
  for (let n = 1; n <= total && k < want.length; n++) {
    const x = xs[n - 1] ?? 0
    sum += x
    sumSq += x * x
    if (n === want[k]) {
      const mean = sum / n
      const variance = n > 1 ? Math.max(0, (sumSq - n * mean * mean) / (n - 1)) : 0
      const half = Z95 * Math.sqrt(variance / n)
      out.push({ trials: n, mean, lo: Math.max(0, mean - half), hi: mean + half })
      k++
    }
  }
  return out
}
