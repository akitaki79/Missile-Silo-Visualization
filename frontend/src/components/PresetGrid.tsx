import { Card } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { MissilePreset } from '@/types'

interface PresetGridProps {
  presets: MissilePreset[]
  /** Selected preset id; undefined = Custom. */
  selectedId: string | undefined
  onSelect: (preset: MissilePreset) => void
  /** Choose Custom: keep the current values and unlock the fields. */
  onCustom: () => void
}

/**
 * 2-column grid of preset cards plus Custom. While a preset is selected its values are
 * locked in the fields; Custom (or clicking into a field) unlocks them.
 */
export function PresetGrid({ presets, selectedId, onSelect, onCustom }: PresetGridProps) {
  return (
    <div role="radiogroup" aria-label="Missile presets" className="grid grid-cols-2 gap-2">
      {presets.map((p) => (
        <Tooltip key={p.id}>
          <TooltipTrigger asChild>
            <PresetCard
              label={p.label}
              value={`CEP ${p.cepM} m · LR ${p.lethalRadiusM} m`}
              selected={p.id === selectedId}
              onClick={() => onSelect(p)}
            />
          </TooltipTrigger>
          <TooltipContent className="max-w-60">{p.source}</TooltipContent>
        </Tooltip>
      ))}
      <PresetCard
        label="Custom"
        value="Edit the fields below"
        selected={selectedId === undefined}
        onClick={selectedId === undefined ? undefined : onCustom}
      />
    </div>
  )
}

function PresetCard({
  label,
  value,
  selected,
  onClick,
  ...rest
}: {
  label: string
  value: string
  selected: boolean
  onClick?: () => void
} & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      // Already-selected Custom has nothing to do, so it isn't clickable.
      disabled={!onClick}
      onClick={onClick}
      className="group rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
      {...rest}
    >
      <Card
        size="sm"
        className={cn(
          'h-full gap-1 px-3 transition-colors group-enabled:group-hover:bg-accent',
          // Plain utilities (not a custom @utility) so tailwind-merge drops the
          // Card's own bg-card / ring-foreground/10; otherwise the selection never shows.
          selected &&
            'bg-maroon/8 text-maroon ring-[1.5px] ring-maroon group-enabled:group-hover:bg-maroon/12',
        )}
      >
        <span className="text-xs leading-tight font-semibold">{label}</span>
        {/* Full strength when selected: 75% maroon on the maroon tint is only 4.25:1. */}
        <span className="text-xs text-current/75 tabular-nums group-aria-checked:text-current">
          {value}
        </span>
      </Card>
    </button>
  )
}
