import { PencilLine } from 'lucide-react'
import { byName } from '@/config/presets'
import { cn } from '@/lib/utils'
import type { MissilePreset } from '@/types'

interface PresetListProps {
  presets: MissilePreset[]
  /** Selected preset id; undefined = Custom. */
  selectedId: string | undefined
  onSelect: (preset: MissilePreset) => void
  /** Choose Custom: keep the current values and unlock the fields. */
  onCustom: () => void
}

const SELECTED = 'border-maroon bg-maroon/8 text-maroon ring-1 ring-maroon'

/**
 * One column of presets, one row each, then a separate Custom button. While a preset is
 * selected its values are locked in the fields; Custom (or clicking into a field) unlocks them.
 */
export function PresetList({ presets, selectedId, onSelect, onCustom }: PresetListProps) {
  const custom = selectedId === undefined
  return (
    <div className="grid gap-2">
      <div role="radiogroup" aria-labelledby="presets-label" className="grid gap-1">
        {byName(presets).map((p) => {
          const selected = p.id === selectedId
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(p)}
              className={cn(
                'flex items-baseline justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-left text-xs transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50',
                selected && `${SELECTED} hover:bg-maroon/12`,
              )}
            >
              <span className="font-semibold">{p.label}</span>
              {/* Full strength when selected: 75% maroon on the maroon tint is only 4.25:1. */}
              <span
                className={cn(
                  'shrink-0 tabular-nums',
                  selected ? 'text-current' : 'text-muted-foreground',
                )}
              >
                CEP {p.cepM} m · LR {p.lethalRadiusM} m
              </span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        aria-pressed={custom}
        // Already on Custom: nothing to do, so it isn't clickable.
        disabled={custom}
        onClick={onCustom}
        className={cn(
          'flex items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs font-semibold transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default',
          custom && `${SELECTED} border-solid hover:bg-maroon/8`,
        )}
      >
        <PencilLine className="size-3.5" aria-hidden />
        {custom ? 'Custom values: edit the fields below' : 'Use custom values'}
      </button>
    </div>
  )
}
