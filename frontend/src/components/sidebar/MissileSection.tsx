import { PanelSection } from '@/components/PanelSection'
import { PresetList } from '@/components/PresetList'
import { PresetSourcesDialog } from '@/components/PresetSourcesDialog'
import { LEFT_SECTIONS } from '@/components/sections'
import { UnitInput } from '@/components/UnitInput'
import { matchPreset, presetSetFor } from '@/config/presets'
import type { SimulatorParamsApi } from '@/hooks/useSimulatorParams'
import { useState } from 'react'
import { LethalRadiusField, type LrMode } from '@/components/sidebar/LethalRadiusField'
import type { MissilePreset } from '@/types'

/** The weapon: accuracy and effect. Reliabilities are under Advanced. */
export function MissileSection({ sim }: { sim: SimulatorParamsApi }) {
  const { inputs, values, errors, actions, summary } = sim
  const set = presetSetFor(summary?.country)
  const [lrMode, setLrMode] = useState<LrMode>('direct')
  // Selected preset: the one matching the current values, unless the user chose Custom.
  const current = matchPreset(set.presets, values)
  const selected = sim.state.custom ? undefined : current
  const locked = selected
    ? `From the ${selected.label} preset. Editing switches to Custom.`
    : undefined
  const unlock = () => actions.setCustom(true)
  // Presets define the lethal radius directly, so picking one returns to that mode.
  const pickPreset = (p: MissilePreset) => {
    setLrMode('direct')
    actions.applyPreset(p)
  }
  return (
    <PanelSection section={LEFT_SECTIONS.missile}>
      <div className="grid gap-4">
        {/* Presets first: you pick a known system, then adjust the fields it fills. */}
        <div className="grid gap-2">
          <div className="flex min-h-6 items-center justify-between gap-2">
            <p id="presets-label" className="text-xs font-medium">
              Preset
            </p>
            <PresetSourcesDialog set={set} country={summary?.country} />
          </div>
          <PresetList
            presets={set.presets}
            selectedId={selected?.id}
            onSelect={pickPreset}
            onCustom={unlock}
          />
        </div>
        <UnitInput
          label="CEP"
          unit="m"
          value={inputs.cepM}
          onChange={(v) => actions.setInput('cepM', v)}
          error={errors.cepM}
          hint="Radius containing half of all impacts. Smaller is more accurate"
          locked={locked}
          onUnlock={unlock}
        />
        <LethalRadiusField
          mode={lrMode}
          onModeChange={setLrMode}
          value={inputs.lethalRadiusM}
          error={errors.lethalRadiusM}
          onChange={(v) => actions.setInput('lethalRadiusM', v)}
          defaultYieldKt={current?.yieldKt ?? set.presets[0]?.yieldKt ?? 100}
          defaultHardnessPsi={set.hardnessPsi}
          hardnessNote={set.hardnessNote}
          locked={locked}
          onUnlock={unlock}
        />
      </div>
    </PanelSection>
  )
}
