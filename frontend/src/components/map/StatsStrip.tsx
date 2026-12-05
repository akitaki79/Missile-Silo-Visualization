import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface StatCell {
  label: string
  value: ReactNode
  /**
   * Echoes an input that's already visible in the controls. Hidden when the map is
   * narrow (mobile, or both panels open on a small laptop), so the run's outcome
   * cells never get cut off.
   */
  secondary?: boolean
}

/**
 * Floating summary over the top-centre of the map. Sized by the map's container
 * (`@container` on MapView's root), not the viewport, because side panels change the
 * map's width independently of the window:
 *   ≥ 44rem  one row, every cell
 *   ≥ 24rem  one row, outcome cells only
 *   < 24rem  outcome cells stacked as label/value rows (a 294 px map can't fit a row)
 */
export function StatsStrip({ cells }: { cells: StatCell[] }) {
  return (
    <Card
      size="sm"
      className="absolute top-3 left-1/2 z-10 max-w-[calc(100%-7.5rem)] -translate-x-1/2 p-0 shadow-lg shadow-foreground/5"
    >
      <dl className="flex flex-col divide-y @min-[24rem]:flex-row @min-[24rem]:divide-x @min-[24rem]:divide-y-0">
        {cells.map(({ label, value, secondary }) => (
          <div
            key={label}
            className={cn(
              'flex min-w-0 shrink-0 items-baseline justify-between gap-3 px-3 py-1.5',
              '@min-[24rem]:grid @min-[24rem]:justify-start @min-[24rem]:gap-0.5 @min-[24rem]:py-2',
              '@min-[44rem]:px-4 @min-[44rem]:py-2.5',
              // Explicit @min-[24rem]:hidden: tailwind-merge keeps the row-layout
              // @min-[24rem]:grid above (different variant), which would re-show these.
              secondary && 'hidden @min-[24rem]:hidden @min-[44rem]:grid',
            )}
          >
            <dt className="label-muted whitespace-nowrap">{label}</dt>
            <dd className="text-sm font-semibold whitespace-nowrap tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
