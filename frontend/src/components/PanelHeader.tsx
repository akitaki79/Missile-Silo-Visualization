import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PanelHeaderProps {
  title: string
  /** Larger title for the main (left) panel. */
  size?: 'lg' | 'md'
  /** Extra header buttons. */
  actions?: ReactNode
}

export function PanelHeader({ title, size = 'md', actions }: PanelHeaderProps) {
  return (
    <header className="border-b px-5 pt-5 pb-4">
      <div className="flex items-start gap-3">
        <div className="grid min-w-0 flex-1">
          <h1
            className={cn(
              'font-bold tracking-tight text-balance',
              size === 'lg' ? 'text-[1.625rem] leading-[1.1]' : 'text-xl leading-tight',
            )}
          >
            {title}
          </h1>
        </div>
        {actions}
      </div>
    </header>
  )
}
