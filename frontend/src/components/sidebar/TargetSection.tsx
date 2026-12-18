import { ExternalLink } from 'lucide-react'
import { Fragment } from 'react'
import { Flag } from '@/components/Flag'
import { Hint } from '@/components/Hint'
import { PanelSection } from '@/components/PanelSection'
import { LEFT_SECTIONS } from '@/components/sections'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { SimulatorParamsApi } from '@/hooks/useSimulatorParams'
import type { BaseSummary, DataStatus } from '@/types'

interface TargetSectionProps {
  sim: SimulatorParamsApi
  summaries: BaseSummary[] | null
  error: string | null
}

/** Silo fields grouped by country (alphabetical), fields alphabetical within each. */
function byCountry(summaries: BaseSummary[]): [country: string, bases: BaseSummary[]][] {
  const groups = new Map<string, BaseSummary[]>()
  for (const b of [...summaries].sort((a, c) => a.name.localeCompare(c.name)))
    groups.set(b.country, [...(groups.get(b.country) ?? []), b])
  return [...groups.entries()].sort(([a], [c]) => a.localeCompare(c))
}

const STATUS_TAG: Record<DataStatus, string> = {
  placeholder: 'Placeholder data',
  published: 'Open-source data',
  verified: 'Verified data',
}
const STATUS_NOTE: Record<DataStatus, string> = {
  placeholder: 'Unverified placeholder coordinates.',
  published: 'Published open-source data, not independently verified.',
  verified: 'Coordinates checked by the lab.',
}

/** What is being attacked. */
export function TargetSection({ sim, summaries, error }: TargetSectionProps) {
  const { baseId, summary, actions } = sim
  const empty = summaries?.length === 0

  return (
    <PanelSection section={LEFT_SECTIONS.target}>
      <div className="grid gap-1.5">
        <div className="flex min-h-5 items-center gap-1">
          <Label htmlFor="target-base" className="text-xs font-medium">
            Silo field
          </Label>
        </div>
        <Select value={baseId ?? ''} onValueChange={actions.setBase} disabled={!summaries || empty}>
          <SelectTrigger id="target-base" className="w-full bg-card">
            <SelectValue
              placeholder={
                error ? 'Failed to load bases' : !summaries ? 'Loading bases…' : 'No bases found'
              }
            />
          </SelectTrigger>
          <SelectContent position="popper" className="max-h-80">
            {summaries &&
              byCountry(summaries).map(([country, bases], i) => (
                <Fragment key={country}>
                  {i > 0 && <SelectSeparator />}
                  <SelectGroup>
                    <SelectLabel>{country}</SelectLabel>
                    {bases.map((b) => (
                      // SelectValue mirrors the item, so the closed trigger shows the same
                      // flag, name and count.
                      <SelectItem key={b.id} value={b.id} className="cursor-pointer gap-1.5">
                        <Flag code={b.countryCode} />
                        {b.name}
                        <span className="text-muted-foreground tabular-nums">
                          · {b.siloCount.toLocaleString()} silos
                        </span>
                        {b.dataStatus === 'placeholder' && (
                          <Badge
                            variant="outline"
                            className="rounded-sm border-maroon/40 text-maroon"
                          >
                            Placeholder data
                          </Badge>
                        )}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </Fragment>
              ))}
          </SelectContent>
        </Select>
        {summary && (
          // Where the coordinates came from, right under the choice it describes.
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <Hint
              label="About this silo field"
              text={STATUS_TAG[summary.dataStatus]}
              side="bottom"
              align="start"
            >
              {summary.siloCount.toLocaleString()} silos
              {summary.location ? ` in ${summary.location}` : ''}. {STATUS_NOTE[summary.dataStatus]}
            </Hint>
            {/* Right-aligned, opposite the data status. */}
            <div className="ml-auto flex flex-wrap items-center gap-x-2">
              {summary.sources?.map((s, i, all) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={s.label}
                  className="inline-flex h-6 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-primary transition-colors hover:bg-muted hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  {all.length > 1 ? `Source ${i + 1}` : 'View source'}
                  <span className="sr-only">: {s.label} (opens in a new tab)</span>
                </a>
              ))}
            </div>
          </div>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
        {empty && (
          <p className="text-xs text-destructive">
            No silo fields found. Add a JSON file to <code>data/bases/</code>.
          </p>
        )}
      </div>
    </PanelSection>
  )
}
