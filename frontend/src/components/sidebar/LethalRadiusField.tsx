import { ArrowLeftRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Hint } from '@/components/Hint'
import { RefLink } from '@/components/RefLink'
import { CitedText } from '@/components/SourceLinks'
import { UnitInput } from '@/components/UnitInput'
import { Button } from '@/components/ui/button'
import { lethalRadiusM } from '@/sim/lethalRadius'
import type { HintPart } from '@/types'

export type LrMode = 'direct' | 'yield'

interface LethalRadiusFieldProps {
  mode: LrMode
  onModeChange: (mode: LrMode) => void
  /** Raw text of the lethal radius input, and its validation error. */
  value: string
  error?: string
  onChange: (lrText: string) => void
  /** Starting values for yield mode: the current weapon's yield and the target's hardness. */
  defaultYieldKt: number
  defaultHardnessPsi: number
  /** Why this target's default hardness; sources named are links. */
  hardnessNote: HintPart[]
  /** Locked to a preset (see UnitInput). */
  locked?: string
  onUnlock?: () => void
}

/** Yield (kt, 4 significant digits) whose Davis & Schilling lethal radius at hardness `h` is `lrM`. */
function yieldFor(lrM: number, h: number): number {
  return Number(((lrM / lethalRadiusM(1, h)) ** 3).toPrecision(4))
}

const positive = (t: string) => {
  const n = Number(t.trim())
  return t.trim() !== '' && Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Lethal radius, entered either directly or from yield and silo hardness (Davis &
 * Schilling 1973). A small link swaps between the two; in yield mode the computed radius
 * is what the simulation uses.
 */
export function LethalRadiusField({
  mode,
  onModeChange,
  value,
  error,
  onChange,
  defaultYieldKt,
  defaultHardnessPsi,
  hardnessNote,
  locked,
  onUnlock,
}: LethalRadiusFieldProps) {
  const [yieldKt, setYieldKt] = useState(String(defaultYieldKt))
  const [hardness, setHardness] = useState(String(defaultHardnessPsi))
  const box = useRef<HTMLDivElement>(null)
  // Focus the first field of the mode the user just switched to (the link they clicked
  // disappears, so focus would otherwise drop to the page).
  const focusOnSwitch = useRef(false)
  useEffect(() => {
    if (!focusOnSwitch.current) return
    focusOnSwitch.current = false
    box.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [mode])

  const y = positive(yieldKt)
  const h = positive(hardness)
  const computed = y !== null && h !== null ? Math.round(lethalRadiusM(y, h)) : null

  function update(nextYield: string, nextHardness: string) {
    const ny = positive(nextYield)
    const nh = positive(nextHardness)
    if (ny !== null && nh !== null) onChange(String(Math.round(lethalRadiusM(ny, nh))))
  }

  function switchTo(next: LrMode) {
    onUnlock?.() // changing how LR is set is editing it
    focusOnSwitch.current = true
    if (next === 'yield') {
      // Keep the lethal radius exactly as it is: keep the hardness (the one entered
      // before, else the target's assumed value) and solve for the yield that gives
      // this LR. LR ∝ Y^(1/3), so Y = (LR / LR(1 kt, H))³.
      const hs = positive(hardness) !== null ? hardness : String(defaultHardnessPsi)
      const lr = positive(value)
      const h = Number(hs)
      setHardness(hs)
      if (lr !== null) setYieldKt(String(yieldFor(lr, h)))
      else {
        const ys = String(defaultYieldKt)
        setYieldKt(ys)
        update(ys, hs)
      }
    }
    // Back to direct entry: the LR field already holds the value yield mode produced.
    onModeChange(next)
  }

  return (
    <div ref={box} className="grid gap-1.5">
      {mode === 'direct' ? (
        <UnitInput
          label="Lethal radius"
          unit="m"
          value={value}
          onChange={onChange}
          error={error}
          hint="A detonation this close to a hardened silo destroys it"
          locked={locked}
          onUnlock={onUnlock}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 items-start gap-3">
            <UnitInput
              label="Yield"
              unit="kt"
              value={yieldKt}
              onChange={(v) => {
                setYieldKt(v)
                update(v, hardness)
              }}
              error={y === null ? 'Enter a positive yield' : undefined}
              hint="Explosive yield of one warhead, in kilotons"
            />
            <UnitInput
              label="Silo hardness"
              unit="psi"
              value={hardness}
              onChange={(v) => {
                setHardness(v)
                update(yieldKt, v)
              }}
              error={h === null ? 'Enter a positive hardness' : undefined}
              hint={
                <>
                  Overpressure the silo survives. Default {defaultHardnessPsi.toLocaleString()} psi.{' '}
                  <CitedText parts={hardnessNote} />
                </>
              }
            />
          </div>
          <p className="flex items-center gap-1 text-sm" aria-live="polite">
            Lethal radius{' '}
            <span className="font-semibold tabular-nums">
              {computed === null ? '—' : `${computed.toLocaleString()} m`}
            </span>
            <Hint label="About the computed lethal radius">
              <RefLink cite="davisSchilling1973" /> formula. Sources differ:{' '}
              <RefLink cite="lawrence2026" /> uses 179 m for 100 kt
            </Hint>
          </p>
        </>
      )}
      <div>
        <Button
          variant="link"
          size="xs"
          className="h-auto gap-1.5 px-0 text-xs has-data-[icon=inline-start]:pl-0"
          onClick={() => switchTo(mode === 'direct' ? 'yield' : 'direct')}
        >
          <ArrowLeftRight data-icon="inline-start" />
          {mode === 'direct' ? 'Use yield and hardness instead' : 'Enter lethal radius instead'}
        </Button>
      </div>
    </div>
  )
}
