import { describe, expect, it } from 'vitest'
import { DEFAULT_FLAGS, DEFAULT_INPUTS, DEFAULT_MAP_OPTIONS } from '@/config/defaults'
import { scenarioFromSearch, scenarioToSearch, type ScenarioState } from '@/lib/scenarioUrl'

const { warheadsPerSilo: _w, ...inputs } = DEFAULT_INPUTS
const defaults: ScenarioState = {
  baseId: null,
  inputs,
  warheadsOverride: null,
  flags: DEFAULT_FLAGS,
  map: DEFAULT_MAP_OPTIONS,
}

describe('scenario URL', () => {
  it('writes nothing for the default scenario', () => {
    expect(scenarioToSearch(defaults, defaults)).toBe('')
  })

  it('writes only the values that differ from the defaults', () => {
    const s: ScenarioState = {
      ...defaults,
      baseId: 'yumen',
      inputs: { ...inputs, cepM: '120', seed: '7' },
    }
    expect(scenarioToSearch(s, defaults)).toBe('base=yumen&cep=120&seed=7')
  })

  it('round-trips every field', () => {
    const s: ScenarioState = {
      baseId: 'hami',
      inputs: {
        cepM: '120',
        lethalRadiusM: '296',
        missilesPerVolley: '300',
        volleys: '3',
        deliveryReliability: '0.9',
        warheadReliability: '0.85',
        seed: '123',
        trials: '5000',
      },
      warheadsOverride: '1',
      flags: { attackerKnowsKills: false, reprogram: true },
      map: {
        basemap: 'light',
        projection: 'globe',
        showLabels: true,
        showRings: true,
        showCep: true,
        showImpacts: false,
        greyscale: true,
      },
    }
    expect(scenarioFromSearch(scenarioToSearch(s, defaults), defaults)).toEqual(s)
  })

  it('reads an empty query as the defaults', () => {
    expect(scenarioFromSearch('', defaults)).toEqual(defaults)
  })

  it('ignores malformed and unknown values', () => {
    const s = scenarioFromSearch(
      '?base=../etc&basemap=evil&proj=flat&bda=yes&labels=2&foo=bar',
      defaults,
    )
    expect(s).toEqual(defaults)
  })

  it('rejects inherited object keys as a basemap', () => {
    for (const key of ['toString', 'constructor', '__proto__'])
      expect(scenarioFromSearch(`?basemap=${key}`, defaults).map.basemap).toBe('satellite')
  })

  it('keeps bad numbers as text so inline validation reports them', () => {
    const s = scenarioFromSearch('?cep=abc', defaults)
    expect(s.inputs.cepM).toBe('abc')
  })

  it('caps the length of numeric text', () => {
    const s = scenarioFromSearch(`?cep=${'9'.repeat(500)}`, defaults)
    expect(s.inputs.cepM).toHaveLength(24)
  })
})
