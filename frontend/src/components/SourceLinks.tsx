import { ExternalLink } from 'lucide-react'
import type { SourceLink } from '@/types'

/** Outbound source links (icon + short citation), rounded rectangles, not pills. */
export function SourceLinks({ sources }: { sources: SourceLink[] }) {
  return sources.map((s) => (
    <a
      key={s.url}
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      title={s.label}
      className="inline-flex h-6 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-primary transition-colors hover:bg-muted hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
      {s.short ?? s.label}
      <span className="sr-only">: {s.label} (opens in a new tab)</span>
    </a>
  ))
}
