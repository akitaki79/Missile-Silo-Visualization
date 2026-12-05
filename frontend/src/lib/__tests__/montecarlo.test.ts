import { describe, expect, it } from 'vitest'
import { summarize } from '@/sim/batch'
import { ci95, convergence } from '@/lib/montecarlo'

describe('Monte Carlo precision', () => {
  it('95% CI is mean ± 1.96 SE', () => {
    const [lo, hi] = ci95({ mean: 10, se: 1 })
    expect(lo).toBeCloseTo(8.04, 2)
    expect(hi).toBeCloseTo(11.96, 2)
  })

  it('convergence ends at the full-sample mean and CI', () => {
    const xs = Array.from({ length: 1000 }, (_, i) => (i * 7919) % 13)
    const pts = convergence(xs)
    const last = pts[pts.length - 1]!
    const s = summarize(xs)
    expect(last.trials).toBe(1000)
    expect(last.mean).toBeCloseTo(s.mean, 10)
    const [lo, hi] = ci95(s)
    expect(last.lo).toBeCloseTo(lo, 8)
    expect(last.hi).toBeCloseTo(hi, 8)
  })

  it('uses increasing, log-spaced trial counts starting at 10', () => {
    const pts = convergence(
      Array.from({ length: 5000 }, (_, i) => i % 3),
      30,
    )
    expect(pts[0]!.trials).toBe(10)
    for (let i = 1; i < pts.length; i++) expect(pts[i]!.trials).toBeGreaterThan(pts[i - 1]!.trials)
    expect(pts.length).toBeLessThanOrEqual(31)
  })

  it('never reports a negative interval for a count', () => {
    expect(ci95({ mean: 0.001, se: 0.001 })[0]).toBe(0)
    for (const p of convergence([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]))
      expect(p.lo).toBeGreaterThanOrEqual(0)
  })

  it('summarize handles 100,000 values without overflowing the stack', () => {
    const xs = Array.from({ length: 100_000 }, (_, i) => i % 50)
    const s = summarize(xs)
    expect([s.min, s.max]).toEqual([0, 49])
  })
})
