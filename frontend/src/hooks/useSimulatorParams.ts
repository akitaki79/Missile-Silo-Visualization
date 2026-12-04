import { useEffect, useMemo, useReducer, useRef } from 'react'
import {
  DEFAULT_BASE_ID,
  DEFAULT_FLAGS,
  DEFAULT_INPUTS,
  DEFAULT_MAP_OPTIONS,
  DEFAULT_WARHEADS_PER_SILO,
  WARHEADS_PER_SILO_BY_COUNTRY,
} from '@/config/defaults'
import { presetSetFor } from '@/config/presets'
import { scenarioFromSearch, scenarioToSearch, type ScenarioState } from '@/lib/scenarioUrl'
import { validateInputs } from '@/lib/validation'
import type {
  BaseSummary,
  MapOptions,
  MissilePreset,
  NumericField,
  NumericInputs,
  SimFlag,
  SimulatorParams,
} from '@/types'

/**
 * All simulator + map-display state in one reducer. Components only see
 * `state`, derived values, and `actions`. `params` is null while any field is
 * invalid; `runKey` changes whenever a value that affects a run changes.
 */
// baseId: null = "not chosen yet", fall back to the first available base.
// inputs: every numeric field except warheadsPerSilo, which defaults per base.
// warheadsOverride: user-typed warheads per silo; null = use the base's default.
// custom: the user chose to edit the weapon values (Custom), so presets don't lock them.
// countryDefaultsPending: the weapon still has to follow the silo field's country (its
// first preset) once the base list says which country that is; false when a link set
// CEP or lethal radius itself. UI state only; not written to the URL.
type State = ScenarioState & { custom: boolean; countryDefaultsPending: boolean }

type Action =
  | { type: 'setBase'; baseId: string; preset?: MissilePreset }
  | { type: 'setInput'; field: NumericField; value: string }
  | { type: 'applyPreset'; preset: MissilePreset }
  | { type: 'setFlag'; flag: SimFlag; value: boolean }
  | { type: 'setMap'; patch: Partial<MapOptions> }
  | { type: 'resetParams'; inputs: State['inputs'] }
  | { type: 'replaceParams'; params: ScenarioParams }
  | { type: 'setCustom'; value: boolean }
  | { type: 'adoptCountryDefaults'; preset?: MissilePreset }

const { warheadsPerSilo: _unused, ...initialInputs } = DEFAULT_INPUTS

const initialState: State = {
  baseId: null,
  inputs: initialInputs,
  warheadsOverride: null,
  flags: DEFAULT_FLAGS,
  map: DEFAULT_MAP_OPTIONS,
  custom: false,
  countryDefaultsPending: true,
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setBase':
      // A new base brings its own warheads-per-silo default, and a base in another
      // country brings that country's default weapon (its preset set differs).
      return {
        ...state,
        baseId: action.baseId,
        warheadsOverride: null,
        inputs: action.preset ? withPreset(state.inputs, action.preset) : state.inputs,
        custom: action.preset ? false : state.custom,
      }
    case 'setInput':
      if (action.field === 'warheadsPerSilo') return { ...state, warheadsOverride: action.value }
      return { ...state, inputs: { ...state.inputs, [action.field]: action.value } }
    case 'adoptCountryDefaults':
      return {
        ...state,
        inputs: action.preset ? withPreset(state.inputs, action.preset) : state.inputs,
        countryDefaultsPending: false,
      }
    case 'applyPreset':
      return { ...state, inputs: withPreset(state.inputs, action.preset), custom: false }
    case 'setFlag':
      return { ...state, flags: { ...state.flags, [action.flag]: action.value } }
    case 'setMap':
      return { ...state, map: { ...state.map, ...action.patch } }
    case 'resetParams':
      // Keeps the selected base and map display options.
      return {
        ...state,
        inputs: action.inputs,
        warheadsOverride: null,
        flags: DEFAULT_FLAGS,
        custom: false,
      }
    case 'replaceParams':
      return { ...state, ...action.params }
    case 'setCustom':
      return { ...state, custom: action.value }
  }
}

/** A preset changes CEP and lethal radius only. */
function withPreset(inputs: State['inputs'], p: MissilePreset): State['inputs'] {
  return {
    ...inputs,
    cepM: String(p.cepM),
    lethalRadiusM: String(p.lethalRadiusM),
  }
}

/** Defaults for silos in `country`: global defaults with that country's first preset. */
export function defaultInputsFor(country: string | undefined): State['inputs'] {
  const first = presetSetFor(country).presets[0]
  return first ? withPreset(initialInputs, first) : initialInputs
}

/** The part of the state that "Restore defaults" resets (and Undo puts back). */
export type ScenarioParams = Pick<State, 'inputs' | 'warheadsOverride' | 'flags'>

export type ChangeableField = NumericField | SimFlag

/** Same number counts as unchanged ("90.0" vs "90"); unparseable text counts as changed. */
function sameValue(a: string, b: string): boolean {
  if (a.trim() === b.trim()) return true
  const x = Number(a.trim())
  return a.trim() !== '' && Number.isFinite(x) && x === Number(b)
}

export function defaultWarheadsPerSilo(base: BaseSummary | undefined): number {
  return (
    base?.warheadsPerSilo ??
    (base && WARHEADS_PER_SILO_BY_COUNTRY[base.country]) ??
    DEFAULT_WARHEADS_PER_SILO
  )
}

/** Initial state from the page URL, so a shared link reopens the same scenario. */
function initState(): State {
  try {
    const search = new URLSearchParams(window.location.search)
    return {
      ...scenarioFromSearch(window.location.search, initialState),
      custom: false,
      // A link that sets the weapon keeps it; otherwise use the field's country default.
      countryDefaultsPending: !search.has('cep') && !search.has('lr'),
    }
  } catch {
    return initialState
  }
}

export function useSimulatorParams(summaries: BaseSummary[] | null) {
  const [state, dispatch] = useReducer(reducer, undefined, initState)
  // A base named in the URL is only trusted once the list confirms it exists; an unknown
  // id falls back to the first base instead of failing to load.
  const known = state.baseId !== null && summaries?.some((b) => b.id === state.baseId)
  const fallback = summaries?.find((b) => b.id === DEFAULT_BASE_ID) ?? summaries?.[0]
  const baseId = (known ? state.baseId : fallback?.id) ?? null
  const summary = summaries?.find((b) => b.id === baseId)
  // First time the country is known: its default weapon (adjusting state during render,
  // React's pattern for state derived from a prop change; runs once).
  if (state.countryDefaultsPending && summary)
    dispatch({ type: 'adoptCountryDefaults', preset: presetSetFor(summary.country).presets[0] })

  // Mirror the scenario into the address bar (replace, not push: editing a value
  // shouldn't fill the back button's history).
  useEffect(() => {
    if (!summaries) return // keep a shared link intact until the base list confirms it
    const query = scenarioToSearch({ ...state, baseId }, initialState)
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`)
      window.history.replaceState(window.history.state, '', url)
  }, [state, baseId, summaries])

  const inputs = useMemo<NumericInputs>(
    () => ({
      ...state.inputs,
      warheadsPerSilo: state.warheadsOverride ?? String(defaultWarheadsPerSilo(summary)),
    }),
    [state.inputs, state.warheadsOverride, summary],
  )

  const { values, errors } = useMemo(() => validateInputs(inputs), [inputs])

  const params = useMemo<SimulatorParams | null>(() => {
    if (!baseId || Object.keys(errors).length > 0) return null
    const v = values as Record<NumericField, number>
    return { baseId, ...v, ...state.flags }
  }, [baseId, values, errors, state.flags])

  // Identity of a run: changes to any of these make an in-progress run stale.
  const runKey = useMemo(() => {
    if (!params) return null
    const { warheadsPerSilo: _w, trials: _t, ...run } = params
    return JSON.stringify(run)
  }, [params])

  // Which scenario values differ from their defaults (drives "Restore defaults" and the
  // Advanced section's "n changed" note, so hidden edits stay visible).
  const changed = useMemo<ChangeableField[]>(() => {
    const out: ChangeableField[] = []
    const defaults = defaultInputsFor(summary?.country)
    for (const f of Object.keys(defaults) as (keyof typeof defaults)[])
      if (!sameValue(state.inputs[f], defaults[f])) out.push(f)
    if (
      state.warheadsOverride !== null &&
      !sameValue(state.warheadsOverride, String(defaultWarheadsPerSilo(summary)))
    )
      out.push('warheadsPerSilo')
    for (const f of Object.keys(DEFAULT_FLAGS) as SimFlag[])
      if (state.flags[f] !== DEFAULT_FLAGS[f]) out.push(f)
    return out
  }, [state.inputs, state.warheadsOverride, state.flags, summary])

  // Latest values for the stable action callbacks (read at event time, not in render).
  const summariesRef = useRef(summaries)
  const summaryRef = useRef(summary)
  useEffect(() => {
    summariesRef.current = summaries
    summaryRef.current = summary
  })

  const actions = useMemo(
    () => ({
      setBase: (id: string) => {
        const next = summariesRef.current?.find((b) => b.id === id)
        const changesCountry = next && next.country !== summaryRef.current?.country
        dispatch({
          type: 'setBase',
          baseId: id,
          preset: changesCountry ? presetSetFor(next.country).presets[0] : undefined,
        })
      },
      setInput: (field: NumericField, value: string) =>
        dispatch({ type: 'setInput', field, value }),
      applyPreset: (preset: MissilePreset) => dispatch({ type: 'applyPreset', preset }),
      setFlag: (flag: SimFlag, value: boolean) => dispatch({ type: 'setFlag', flag, value }),
      setMap: (patch: Partial<MapOptions>) => dispatch({ type: 'setMap', patch }),
      resetParams: () =>
        dispatch({ type: 'resetParams', inputs: defaultInputsFor(summaryRef.current?.country) }),
      replaceParams: (params: ScenarioParams) => dispatch({ type: 'replaceParams', params }),
      /** Unlock the weapon fields for editing (selects Custom, keeps the values). */
      setCustom: (value: boolean) => dispatch({ type: 'setCustom', value }),
    }),
    [],
  )

  const current: ScenarioParams = {
    inputs: state.inputs,
    warheadsOverride: state.warheadsOverride,
    flags: state.flags,
  }

  return {
    state,
    baseId,
    summary,
    inputs,
    values,
    errors,
    params,
    runKey,
    actions,
    changed,
    current,
  }
}

export type SimulatorParamsApi = ReturnType<typeof useSimulatorParams>
