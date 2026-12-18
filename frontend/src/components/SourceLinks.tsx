import { Fragment } from 'react'
import type { HintPart, SourceLink } from '@/types'

const LINK = 'underline decoration-current/40 underline-offset-2 hover:decoration-current'

/** A source named the one way it is named everywhere ("Author (Year)"), linked to it. */
export function Cite({ source, text }: { source: SourceLink; text?: string }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      title={source.label}
      className={LINK}
    >
      {text ?? source.short ?? source.label}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** Text whose citations are links to their sources (same style as RefLink). */
export function CitedText({ parts }: { parts: HintPart[] }) {
  return parts.map((p, i) =>
    typeof p === 'string' ? (
      <Fragment key={i}>{p}</Fragment>
    ) : (
      <Cite key={i} source={p.source} text={p.text} />
    ),
  )
}
