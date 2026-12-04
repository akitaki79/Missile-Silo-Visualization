import { describe, expect, it } from 'vitest'
import { PRESETS_BY_COUNTRY, presetSetFor } from '@/config/presets'
import { defaultInputsFor } from '@/hooks/useSimulatorParams'
import { lethalRadiusM } from '@/sim/lethalRadius'

describe('country presets', () => {
  const sets = Object.entries(PRESETS_BY_COUNTRY)

  it('covers every country that has silo fields', () => {
    expect(Object.keys(PRESETS_BY_COUNTRY).sort()).toEqual(['China', 'Russia', 'United States'])
  })

  it.each(sets)('%s: every preset cites a clickable source', (_c, set) => {
    expect(set.presets.length).toBeGreaterThan(0)
    expect(set.hardnessSources.length).toBeGreaterThan(0)
    for (const p of set.presets) {
      expect(p.sources?.length, p.id).toBeGreaterThan(0)
      for (const s of p.sources ?? []) expect(s.url).toMatch(/^https:\/\//)
    }
  })

  it.each(sets)('%s: preset ids are unique and values are in range', (_c, set) => {
    const ids = set.presets.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of set.presets) {
      expect(p.cepM).toBeGreaterThan(0)
      expect(p.lethalRadiusM).toBeGreaterThan(0)
    }
  })

  it('computes non-Lawrence lethal radii from yield and the assumed hardness', () => {
    const us = PRESETS_BY_COUNTRY['United States']!
    const ss18 = us.presets.find((p) => p.id === 'ss18-us')!
    expect(ss18.lethalRadiusM).toBe(Math.round(lethalRadiusM(800, us.hardnessPsi)))
    const ru = PRESETS_BY_COUNTRY.Russia!
    expect(ru.presets.find((p) => p.id === 'd5-w76-ru')!.lethalRadiusM).toBe(
      Math.round(lethalRadiusM(90, 1500)),
    )
  })

  it("keeps Lawrence's published values for Chinese silos", () => {
    const w76 = PRESETS_BY_COUNTRY.China!.presets[0]!
    expect([w76.cepM, w76.lethalRadiusM]).toEqual([90, 179])
  })

  it('falls back to the China set for an unknown country', () => {
    expect(presetSetFor('Atlantis')).toBe(PRESETS_BY_COUNTRY.China)
  })

  it("uses each country's first preset as its defaults", () => {
    const us = defaultInputsFor('United States')
    const first = PRESETS_BY_COUNTRY['United States']!.presets[0]!
    expect(us.cepM).toBe(String(first.cepM))
    expect(us.lethalRadiusM).toBe(String(first.lethalRadiusM))
    expect(defaultInputsFor('China').cepM).toBe('90')
  })
})
