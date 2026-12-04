/**
 * Scenario ⇄ URL query string, so a run can be shared or bookmarked and reproduced
 * exactly (with the seed, the same volleys land in the same places).
 *
 * Only values that differ from the defaults are written, so the default scenario has a
 * bare URL. Parsing treats the query as untrusted: unknown keys are ignored, numeric
 * fields are kept as text (capped in length) and validated by the normal inline
 * validation, and enums/flags fall back to their defaults when malformed.
 */
import { BASEMAPS } from '@/config/defaults'
import type { BasemapId, MapOptions, NumericField, ProjectionId, SimFlag } from '@/types'

export type ScenarioInputField = Exclude<NumericField, 'warheadsPerSilo'>

export interface ScenarioState {
  baseId: string | null
  inputs: Record<ScenarioInputField, string>
  /** null = use the base's default. */
  warheadsOverride: string | null
  flags: Record<SimFlag, boolean>
  map: MapOptions
}

const INPUT_KEYS: Record<ScenarioInputField, string> = {
  cepM: 'cep',
  lethalRadiusM: 'lr',
  missilesPerVolley: 'n',
  volleys: 'v',
  deliveryReliability: 'rdel',
  warheadReliability: 'rwh',
  seed: 'seed',
  trials: 'trials',
}
const FLAG_KEYS: Record<SimFlag, string> = { attackerKnowsKills: 'bda', reprogram: 'reprog' }
const MAP_FLAG_KEYS = {
  showLabels: 'labels',
  showRings: 'rings',
  showCep: 'cep_rings',
  showImpacts: 'impacts',
  greyscale: 'grey',
} as const satisfies Partial<Record<keyof MapOptions, string>>

const BASE_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/
const MAX_INPUT_LENGTH = 24
const PROJECTIONS: readonly ProjectionId[] = ['mercator', 'globe']

export function scenarioToSearch(state: ScenarioState, defaults: ScenarioState): string {
  const q = new URLSearchParams()
  if (state.baseId) q.set('base', state.baseId)
  for (const [field, key] of entries(INPUT_KEYS)) {
    const value = state.inputs[field].trim()
    if (value !== defaults.inputs[field]) q.set(key, value)
  }
  if (state.warheadsOverride !== null) q.set('wps', state.warheadsOverride.trim())
  for (const [flag, key] of entries(FLAG_KEYS)) {
    if (state.flags[flag] !== defaults.flags[flag]) q.set(key, state.flags[flag] ? '1' : '0')
  }
  if (state.map.basemap !== defaults.map.basemap) q.set('basemap', state.map.basemap)
  if (state.map.projection !== defaults.map.projection) q.set('proj', state.map.projection)
  for (const [opt, key] of entries(MAP_FLAG_KEYS)) {
    if (state.map[opt] !== defaults.map[opt]) q.set(key, state.map[opt] ? '1' : '0')
  }
  return q.toString()
}

export function scenarioFromSearch(search: string, defaults: ScenarioState): ScenarioState {
  const q = new URLSearchParams(search)
  const text = (key: string) => {
    const v = q.get(key)
    return v === null ? null : v.trim().slice(0, MAX_INPUT_LENGTH)
  }
  const flag = (key: string, fallback: boolean) => {
    const v = q.get(key)
    return v === '1' ? true : v === '0' ? false : fallback
  }

  const inputs = { ...defaults.inputs }
  for (const [field, key] of entries(INPUT_KEYS)) {
    const v = text(key)
    if (v !== null) inputs[field] = v
  }
  const flags = { ...defaults.flags }
  for (const [f, key] of entries(FLAG_KEYS)) flags[f] = flag(key, defaults.flags[f])

  const basemap = q.get('basemap')
  const projection = q.get('proj')
  const map: MapOptions = {
    ...defaults.map,
    basemap:
      basemap !== null && Object.hasOwn(BASEMAPS, basemap)
        ? (basemap as BasemapId)
        : defaults.map.basemap,
    projection: PROJECTIONS.includes(projection as ProjectionId)
      ? (projection as ProjectionId)
      : defaults.map.projection,
  }
  for (const [opt, key] of entries(MAP_FLAG_KEYS)) map[opt] = flag(key, defaults.map[opt])

  const base = q.get('base')
  return {
    baseId: base !== null && BASE_ID.test(base) ? base : defaults.baseId,
    inputs,
    warheadsOverride: text('wps') ?? defaults.warheadsOverride,
    flags,
    map,
  }
}

function entries<K extends string, V>(o: Record<K, V>): [K, V][] {
  return Object.entries(o) as [K, V][]
}
