import { UndoableResetButton } from '@/components/UndoableResetButton'
import { CollapsibleSection, SubGroup } from '@/components/CollapsibleSection'
import { Hint } from '@/components/Hint'
import { LEFT_SECTIONS } from '@/components/sections'
import { UnitInput } from '@/components/UnitInput'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { defaultWarheadsPerSilo, type SimulatorParamsApi } from '@/hooks/useSimulatorParams'
import type { NumericField, SimFlag } from '@/types'

/** Simulation values people rarely change. Everything here has a sensible default. */
const ADVANCED_FIELDS: readonly (NumericField | SimFlag)[] = [
  'deliveryReliability',
  'warheadReliability',
  'attackerKnowsKills',
  'reprogram',
  'warheadsPerSilo',
]

const FLAGS: { flag: SimFlag; label: string; hint: string }[] = [
  {
    flag: 'attackerKnowsKills',
    label: 'Attacker knows which silos were destroyed',
    hint: 'Later volleys target only the silos that survived',
  },
  {
    flag: 'reprogram',
    label: 'Reprogram detected boost failures',
    hint: 'Boost failures are replaced before warheads are assigned',
  },
]

/**
 * Advanced simulation settings, grouped by what they do, plus Restore defaults.
 * Collapsed by default; says "n changed" when hidden values aren't defaults; opens
 * itself when one of its fields is invalid and stays open while you edit.
 */
export function AdvancedSection({
  sim,
  open: userOpen,
  onOpenChange: setUserOpen,
}: {
  sim: SimulatorParamsApi
  /** Lifted so the rail can open it. */
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { inputs, errors, state, actions, summary } = sim
  const hasError = ADVANCED_FIELDS.some((f) => f in errors)
  const open = userOpen || hasError
  const hiddenChanges = sim.changed.filter((f) => ADVANCED_FIELDS.includes(f)).length

  const edit = (field: NumericField, value: string) => {
    setUserOpen(true) // a section opened by an error mustn't snap shut once it's fixed
    actions.setInput(field, value)
  }

  return (
    <CollapsibleSection
      section={LEFT_SECTIONS.advanced}
      open={open}
      onOpenChange={setUserOpen}
      changed={hiddenChanges}
    >
      <SubGroup title="Reliability">
        <div className="grid grid-cols-2 items-start gap-3">
          <UnitInput
            label="Delivery"
            value={inputs.deliveryReliability}
            onChange={(v) => edit('deliveryReliability', v)}
            error={errors.deliveryReliability}
            hint="Chance a missile survives boost (0–1). A failure delivers nothing"
          />
          <UnitInput
            label="Warhead"
            value={inputs.warheadReliability}
            onChange={(v) => edit('warheadReliability', v)}
            error={errors.warheadReliability}
            hint="Chance an arriving warhead detonates (0–1). Failures are duds"
          />
        </div>
      </SubGroup>

      <SubGroup title="Attacker capabilities">
        {FLAGS.map(({ flag, label, hint }) => (
          <div key={flag} className="flex items-start gap-2.5">
            <Checkbox
              id={`flag-${flag}`}
              checked={state.flags[flag]}
              onCheckedChange={(c) => actions.setFlag(flag, c === true)}
              className="mt-0.5"
            />
            <div className="flex items-start gap-1">
              <Label htmlFor={`flag-${flag}`} className="text-sm leading-snug font-normal">
                {label}
              </Label>
              <Hint label={`About: ${label}`}>{hint}</Hint>
            </div>
          </div>
        ))}
      </SubGroup>

      <SubGroup title="Target data">
        <div className="grid grid-cols-2 items-start gap-3">
          <UnitInput
            label="Warheads per silo"
            inputMode="numeric"
            value={inputs.warheadsPerSilo}
            onChange={(v) => edit('warheadsPerSilo', v)}
            error={errors.warheadsPerSilo}
            hint={`Warheads on the missile in each silo. Surviving warheads = surviving silos × this. This silo field's data says ${defaultWarheadsPerSilo(summary)}`}
          />
        </div>
      </SubGroup>

      <RestoreDefaults sim={sim} />
    </CollapsibleSection>
  )
}

/** Resets every simulation value (common and advanced); keeps silo field and display. */
function RestoreDefaults({ sim }: { sim: SimulatorParamsApi }) {
  const n = sim.changed.length
  return (
    <UndoableResetButton
      label="Restore simulation defaults"
      changed={n}
      doneMessage={`Defaults restored: ${n} ${n === 1 ? 'value' : 'values'} reset. Undo available.`}
      onReset={() => {
        const previous = sim.current
        sim.actions.resetParams()
        return () => sim.actions.replaceParams(previous)
      }}
    />
  )
}
