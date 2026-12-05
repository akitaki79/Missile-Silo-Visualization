import { Dices, RotateCcw, Shuffle } from 'lucide-react'
import { UnitInput } from '@/components/UnitInput'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DEFAULT_INPUTS, LIMITS } from '@/config/defaults'
import type { SimulatorParamsApi } from '@/hooks/useSimulatorParams'

/**
 * Rail button for the random seed: edit it, roll a new one, or go back to the default.
 * Same seed, same impacts, so a scenario link reproduces a run exactly.
 */
export function SeedButton({ sim, side }: { sim: SimulatorParamsApi; side: 'left' | 'right' }) {
  const seed = sim.inputs.seed
  const isDefault = seed === DEFAULT_INPUTS.seed
  const set = (v: string) => sim.actions.setInput('seed', v)
  const label = isDefault ? 'Random seed' : `Random seed (${seed}, changed)`
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              className="relative text-muted-foreground"
            >
              <Dices />
              {/* Changed from the default: a dot, like an unsaved marker. */}
              {!isDefault && (
                <span
                  aria-hidden
                  className="absolute top-1 right-1 size-1.5 rounded-full bg-maroon"
                />
              )}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side={side}>Random seed</TooltipContent>
      </Tooltip>
      <PopoverContent side={side} align="end" className="grid w-64 gap-3">
        <UnitInput
          label="Random seed"
          inputMode="numeric"
          value={seed}
          onChange={set}
          error={sim.errors.seed}
          hint="Same seed, same impacts. Change it to see a different draw"
        />
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => set(String(Math.floor(Math.random() * LIMITS.seed.max)))}
          >
            <Shuffle data-icon="inline-start" />
            Random
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => set(DEFAULT_INPUTS.seed)}
            softDisabled={isDefault}
          >
            <RotateCcw data-icon="inline-start" />
            Default
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
