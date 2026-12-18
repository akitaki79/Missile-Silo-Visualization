import { describe, expect, it } from 'vitest'
import type { HintPart } from '@/types'
import { PRESETS_BY_COUNTRY, presetSetFor } from '@/config/presets'
import { defaultInputsFor } from '@/hooks/useSimulatorParams'
import { lethalRadiusM } from '@/sim/lethalRadius'

describe('country presets', () => {
  const sets = Object.entries(PRESETS_BY_COUNTRY)

  it('covers every country that has silo fields', () => {
    expect(Object.keys(PRESETS_BY_COUNTRY).sort()).toEqual(['China', 'Russia', 'United States'])
  })

  it.each(sets)('%s: every value cites a clickable source', (_c, set) => {
    expect(set.presets.length).toBeGreaterThan(0)
    const urls = (parts: HintPart[] = []) =>
      parts.flatMap((p) => (typeof p === 'string' ? [] : [p.source.url]))
    expect(urls(set.hardnessNote).length).toBeGreaterThan(0)
    for (const p of set.presets) {
      const cites = [p.cites.yieldKt, p.cites.cepM, p.cites.lethalRadiusM].filter(Boolean)
      for (const c of cites) expect(c!.source.url, p.id).toMatch(/^https:\/\//)
      for (const u of urls(p.note)) expect(u, p.id).toMatch(/^https:\/\//)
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

  // Papers are named only as links, by their one short name: never in plain text.
  const AUTHORS =
    /Lawrence|Davis|Schilling|Snyder|SIPRI|CSIS|Lieber|Press|Podvig|Kristensen|Leitenberg|\(\d{4}\)/
  it.each(sets)('%s: notes name papers only as links', (_c, set) => {
    const plain = (parts: HintPart[] = []) => parts.filter((p) => typeof p === 'string')
    for (const t of plain(set.hardnessNote)) expect(t).not.toMatch(AUTHORS)
    for (const p of set.presets) {
      for (const t of plain(p.note)) expect(t, p.id).not.toMatch(AUTHORS)
      expect(p.label, p.id).not.toMatch(AUTHORS)
    }
  })

  // Papers link by DOI; only sources that have none (CSIS pages, the Leitenberg report) don't.
  const NO_DOI = /^https:\/\/(missilethreat\.csis\.org|dgi\.umd\.edu)\//
  it.each(sets)('%s: sources link by DOI where one exists', (_c, set) => {
    const urls = [
      ...set.hardnessNote.flatMap((p) => (typeof p === 'string' ? [] : [p.source.url])),
      ...set.presets.flatMap((p) => [
        p.cites.yieldKt.source.url,
        p.cites.cepM.source.url,
        ...(p.cites.lethalRadiusM ? [p.cites.lethalRadiusM.source.url] : []),
        ...(p.note ?? []).flatMap((x) => (typeof x === 'string' ? [] : [x.source.url])),
      ]),
    ]
    for (const u of urls) if (!NO_DOI.test(u)) expect(u).toMatch(/^https:\/\/doi\.org\/10\./)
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
