/** Shared types. Mirrors the data convention documented in /data/README.md. */
import type { SimParams } from '@/sim/types'

/**
 * placeholder: approximate or made up. published: from a cited public dataset, not
 * independently checked by the lab. verified: checked.
 */
export type DataStatus = 'placeholder' | 'published' | 'verified'

/** A clickable citation for where a base's coordinates came from. */
export interface SourceLink {
  label: string
  url: string
  /** Short citation shown on the link, e.g. "Snyder 2024". */
  short?: string
}

export interface Silo {
  id: string
  lat: number
  lon: number
}

/** One file in /data/bases. */
export interface Base {
  id: string
  name: string
  country: string
  /** ISO 3166-1 alpha-2 (drives the flag), e.g. "CN". */
  countryCode?: string
  /** Region within the country, e.g. "Gansu". */
  location?: string
  dataStatus: DataStatus
  /** Plain-text citation. */
  source: string
  sources?: SourceLink[]
  /** Optional; falls back to a per-country default (config/defaults.ts). */
  warheadsPerSilo?: number
  silos: Silo[]
}

/** What GET /api/bases returns for each file. */
export type BaseSummary = Omit<Base, 'silos'> & { siloCount: number }

/** Numeric parameters, entered as text so the user can type freely (e.g. "0."). */
export type NumericField =
  | 'cepM'
  | 'lethalRadiusM'
  | 'missilesPerVolley'
  | 'volleys'
  | 'deliveryReliability'
  | 'warheadReliability'
  | 'seed'
  | 'warheadsPerSilo'
  | 'trials'

export type NumericInputs = Record<NumericField, string>
export type FieldErrors = Partial<Record<NumericField, string>>

export type SimFlag = 'attackerKnowsKills' | 'reprogram'

/**
 * Fully parsed and validated parameters. The engine reads the SimParams part;
 * warheadsPerSilo only scales reported results and trials only sizes batch runs,
 * so changing either never invalidates a run in progress.
 */
export interface SimulatorParams extends SimParams {
  baseId: string
  warheadsPerSilo: number
  trials: number
}

export type BasemapId = 'light' | 'satellite'
export type ProjectionId = 'mercator' | 'globe'

export interface MapOptions {
  basemap: BasemapId
  projection: ProjectionId
  showLabels: boolean
  /** Lethal radius around each detonation. */
  showRings: boolean
  /** CEP circle around each silo (aim point). */
  showCep: boolean
  showImpacts: boolean
  greyscale: boolean
}

export interface MissilePreset {
  id: string
  label: string
  yieldKt: number
  cepM: number
  lethalRadiusM: number
  /** One-line note for the preset's hint (≤ 75 characters). */
  hint?: string
  /** Citation shown in the preset's tooltip. */
  source: string
  sources?: SourceLink[]
}

export interface BasemapDef {
  label: string
  tiles: string[]
  tileSize: number
  maxzoom: number
  attribution: string
}
