import { FileText } from 'lucide-react'
import { Cite, CitedText } from '@/components/SourceLinks'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { byName, LR_FORMULA_SOURCE, type PresetSet } from '@/config/presets'
import type { Citation, HintPart, MissilePreset, SourceLink } from '@/types'

interface PresetSourcesDialogProps {
  set: PresetSet
  /** Target country, for the description. */
  country: string | undefined
}

/**
 * "View sources": one page covering every preset for this target. Each preset lists its
 * values and the source of each; then the silo-hardness assumption and the full references.
 */
export function PresetSourcesDialog({ set, country }: PresetSourcesDialogProps) {
  const anyComputed = set.presets.some((p) => !p.cites.lethalRadiusM)
  const references = uniqueSources([
    ...set.presets.flatMap((p) => [
      p.cites.yieldKt.source,
      p.cites.cepM.source,
      ...(p.cites.lethalRadiusM ? [p.cites.lethalRadiusM.source] : []),
      ...linked(p.note),
    ]),
    ...(anyComputed ? [LR_FORMULA_SOURCE, ...linked(set.hardnessNote)] : []),
  ]).sort((a, b) => (a.short ?? a.label).localeCompare(b.short ?? b.label))

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex h-6 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-primary transition-colors hover:bg-muted hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <FileText className="size-3.5 shrink-0" aria-hidden />
          View sources
        </button>
      </DialogTrigger>
      <DialogContent className="grid max-h-[85dvh] grid-rows-[auto_1fr] gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b p-6 pb-4">
          <DialogTitle className="text-xl font-bold tracking-tight">Missile presets</DialogTitle>
          <DialogDescription>
            Weapons {set.attacker} could use against{' '}
            {country ? `silos in ${countryName(country)}` : 'these silos'}, and where each value
            comes from.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea
          className="min-h-0"
          viewportProps={{
            tabIndex: 0,
            'aria-label': 'Preset sources',
            className: 'focus-visible:ring-inset',
          }}
        >
          <div className="grid gap-6 p-6 text-sm leading-relaxed">
            {byName(set.presets).map((p) => (
              <PresetEntry key={p.id} preset={p} hardnessPsi={set.hardnessPsi} />
            ))}

            {anyComputed && (
              <section className="grid gap-1">
                <h3 className="font-semibold">
                  Silo hardness: {set.hardnessPsi.toLocaleString()} psi
                </h3>
                <p className="text-muted-foreground">
                  Used for every lethal radius computed from yield.{' '}
                  <CitedText parts={set.hardnessNote} />
                </p>
              </section>
            )}

            <section className="grid gap-1">
              <h3 className="font-semibold">References</h3>
              <ul className="ml-4 list-disc space-y-1 text-muted-foreground">
                {references.map((r) => (
                  <li key={r.url}>
                    {/* "CSIS Missile Threat: DF-41" already starts with its short name. */}
                    {r.short && !r.label.startsWith(r.short) && (
                      <span className="text-foreground">{r.short}: </span>
                    )}
                    {r.label}.{' '}
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-primary underline underline-offset-2"
                    >
                      {r.url.replace('https://', '')}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

function PresetEntry({ preset, hardnessPsi }: { preset: MissilePreset; hardnessPsi: number }) {
  const lrCite = preset.cites.lethalRadiusM
  const rows: [label: string, value: string, cite: React.ReactNode][] = [
    ['Yield', `${preset.yieldKt.toLocaleString()} kt`, <CiteAt c={preset.cites.yieldKt} />],
    ['CEP', `${preset.cepM} m`, <CiteAt c={preset.cites.cepM} />],
    [
      'Lethal radius',
      `${preset.lethalRadiusM} m`,
      lrCite ? (
        <CiteAt c={lrCite} />
      ) : (
        <>
          Computed for {hardnessPsi.toLocaleString()} psi silos, <Cite source={LR_FORMULA_SOURCE} />
        </>
      ),
    ],
  ]
  return (
    <section className="grid gap-1">
      <h3 className="flex items-center gap-2 font-semibold">{preset.label}</h3>
      <dl className="divide-y">
        {rows.map(([label, value, cite]) => (
          <div key={label} className="grid grid-cols-[7rem_5rem_1fr] items-baseline gap-3 py-1.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
            <dd className="text-muted-foreground">{cite}</dd>
          </div>
        ))}
      </dl>
      {preset.note && (
        <p className="text-muted-foreground">
          <CitedText parts={preset.note} />
        </p>
      )}
    </section>
  )
}

/** "the United States", "China". */
const countryName = (c: string) => (c === 'United States' ? `the ${c}` : c)

function CiteAt({ c }: { c: Citation }) {
  return (
    <>
      <Cite source={c.source} />
      {c.where && `, ${c.where}`}
    </>
  )
}

function linked(parts: HintPart[] = []): SourceLink[] {
  return parts.flatMap((p) => (typeof p === 'string' ? [] : [p.source]))
}

function uniqueSources(sources: SourceLink[]): SourceLink[] {
  return [...new Map(sources.map((s) => [s.url, s])).values()]
}
