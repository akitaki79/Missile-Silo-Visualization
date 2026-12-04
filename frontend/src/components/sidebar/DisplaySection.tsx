import { Globe, Map as MapIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { UndoableResetButton } from '@/components/UndoableResetButton'
import { SubGroup } from '@/components/CollapsibleSection'
import { PanelSection } from '@/components/PanelSection'
import { Hint } from '@/components/Hint'
import { LEFT_SECTIONS } from '@/components/sections'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { BASEMAPS, DEFAULT_MAP_OPTIONS } from '@/config/defaults'
import type { BasemapId, MapOptions, ProjectionId } from '@/types'

const PROJECTIONS: { id: ProjectionId; label: string; icon: ReactNode }[] = [
  { id: 'mercator', label: 'Web Mercator', icon: <MapIcon aria-hidden /> },
  { id: 'globe', label: 'Globe', icon: <Globe aria-hidden /> },
]

const OVERLAYS: {
  key: Exclude<keyof MapOptions, 'basemap' | 'projection'>
  label: string
  hint?: string
}[] = [
  { key: 'showImpacts', label: 'Impacts' },
  {
    key: 'showCep',
    label: 'CEP circles around silos',
    hint: 'Zoom in to see them: a 90 m circle is smaller than a silo dot at field scale',
  },
  { key: 'showRings', label: 'Lethal radius around detonations' },
  { key: 'showLabels', label: 'Silo labels' },
  { key: 'greyscale', label: 'Greyscale (for figures)' },
]

interface DisplaySectionProps {
  options: MapOptions
  onChange: (patch: Partial<MapOptions>) => void
}

/**
 * How things look, never what happens: basemap, projection, overlays. Kept apart from
 * the simulation settings, with its own reset. The map's Display button and the eye on the rail open it.
 */
export function DisplaySection({ options, onChange }: DisplaySectionProps) {
  const changedKeys = (Object.keys(DEFAULT_MAP_OPTIONS) as (keyof MapOptions)[]).filter(
    (k) => options[k] !== DEFAULT_MAP_OPTIONS[k],
  )

  function reset() {
    const previous = options
    onChange(DEFAULT_MAP_OPTIONS)
    return () => onChange(previous)
  }

  return (
    <PanelSection section={LEFT_SECTIONS.display}>
      <div className="grid gap-5">
        <SegmentedField
          label="Basemap"
          value={options.basemap}
          onChange={(v) => onChange({ basemap: v as BasemapId })}
          items={(Object.keys(BASEMAPS) as BasemapId[]).map((id) => ({
            id,
            label: BASEMAPS[id].label,
          }))}
        />
        <SegmentedField
          label="Projection"
          value={options.projection}
          onChange={(v) => onChange({ projection: v as ProjectionId })}
          items={PROJECTIONS}
        />
        <SubGroup title="Show on map">
          {OVERLAYS.map(({ key, label, hint }) => (
            <div key={key} className="flex items-center gap-2.5">
              <Checkbox
                id={`map-${key}`}
                checked={options[key]}
                onCheckedChange={(c) => onChange({ [key]: c === true })}
              />
              <Label htmlFor={`map-${key}`} className="text-sm font-normal">
                {label}
              </Label>
              {hint && <Hint label={`About: ${label}`}>{hint}</Hint>}
            </div>
          ))}
        </SubGroup>
        <UndoableResetButton
          label="Reset display"
          changed={changedKeys.length}
          doneMessage="Display reset to defaults. Undo available."
          onReset={reset}
        />
      </div>
    </PanelSection>
  )
}

function SegmentedField({
  label,
  value,
  onChange,
  items,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  items: { id: string; label: string; icon?: ReactNode }[]
}) {
  const labelId = useId()
  return (
    <div className="grid gap-1.5">
      <p id={labelId} className="text-xs font-semibold">
        {label}
      </p>
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={0}
        value={value}
        aria-labelledby={labelId}
        // Radix emits "" when the active item is clicked again; keep one selected.
        onValueChange={(v) => v && onChange(v)}
        className="w-full"
      >
        {items.map((item) => (
          <ToggleGroupItem
            key={item.id}
            value={item.id}
            className="relative flex-1 bg-card data-[state=on]:z-10 data-[state=on]:border-maroon data-[state=on]:bg-maroon/8 data-[state=on]:text-maroon"
          >
            {item.icon}
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
