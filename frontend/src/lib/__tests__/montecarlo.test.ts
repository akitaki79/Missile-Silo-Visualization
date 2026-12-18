import { describe, expect, it } from 'vitest'
import { summarize } from '@/sim/batch'
import { ci95, convergence, histogramBins } from '@/lib/montecarlo'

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

describe('histogramBins', () => {
  it('fills gaps with empty bins so the axis is continuous', () => {
    const bins = histogramBins([
      { survivors: 3, count: 2 },
      { survivors: 6, count: 1 },
    ])
    expect(bins.map((b) => [b.label, b.count])).toEqual([
      ['3', 2],
      ['4', 0],
      ['5', 0],
      ['6', 1],
    ])
  })

  it('groups a wide range into at most maxBins bins, keeping every trial', () => {
    const hist = Array.from({ length: 68 }, (_, i) => ({ survivors: 12 + i, count: i + 1 }))
    const bins = histogramBins(hist, 30)
    expect(bins.length).toBeLessThanOrEqual(30)
    expect(bins[0]).toMatchObject({ lo: 12, hi: 14, label: '12–14' })
    expect(bins.at(-1)!.hi).toBe(79)
    const total = (xs: { count: number }[]) => xs.reduce((s, b) => s + b.count, 0)
    expect(total(bins)).toBe(total(hist))
  })

  it('returns nothing for no trials', () => {
    expect(histogramBins([])).toEqual([])
  })
})
