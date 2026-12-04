import { REFERENCES, type ReferenceKey } from '@/sim/references'
import { cn } from '@/lib/utils'

/** A citation that opens the paper (DOI) in a new tab, e.g. "Lawrence (2026)". */
export function RefLink({
  cite,
  children,
  className,
}: {
  cite: ReferenceKey
  /** Link text; defaults to the short citation. */
  children?: React.ReactNode
  className?: string
}) {
  const ref = REFERENCES[cite]
  return (
    <a
      href={ref.url}
      target="_blank"
      rel="noopener noreferrer"
      title={ref.full}
      className={cn(
        'underline decoration-current/40 underline-offset-2 hover:decoration-current',
        className,
      )}
    >
      {children ?? ref.short}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}
