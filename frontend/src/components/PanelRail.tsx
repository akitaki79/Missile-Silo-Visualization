import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from 'lucide-react'
import type { ReactNode } from 'react'
import type { SectionDef } from '@/components/sections'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Side } from '@/hooks/usePanelState'
import { cn } from '@/lib/utils'

interface PanelRailProps {
  side: Side
  sections: SectionDef[]
  /** Panel content visible beside the rail. */
  expanded: boolean
  /** Section (left) or tab (right) the panel is on; highlighted while expanded. */
  activeId: string | null
  /** e.g. "controls" → "Expand controls" / "Collapse controls". */
  noun: string
  shortcut: string
  onToggle: () => void
  /** Go to this section/tab, expanding the panel first if needed. */
  onSection: (sectionId: string) => void
  /** Pinned to the bottom of the rail (e.g. the random-seed button). */
  footer?: ReactNode
}

/**
 * The 44 px icon strip at a panel's outer edge, always visible: a collapse/expand toggle,
 * then one icon per section (left) or tab (right). While expanded, the one the panel is
 * showing is highlighted, so the rail doubles as a "you are here" index.
 */
export function PanelRail({
  side,
  sections,
  expanded,
  activeId,
  noun,
  shortcut,
  onToggle,
  onSection,
  footer,
}: PanelRailProps) {
  const ToggleIcon =
    side === 'left'
      ? expanded
        ? PanelLeftClose
        : PanelLeftOpen
      : expanded
        ? PanelRightClose
        : PanelRightOpen
  const toggleLabel = `${expanded ? 'Collapse' : 'Expand'} ${noun}`
  const tooltipSide = side === 'left' ? 'right' : 'left'

  return (
    <nav
      aria-label={`${noun[0]?.toUpperCase()}${noun.slice(1)} sections`}
      className="flex h-full w-11 shrink-0 flex-col items-center gap-1 py-4"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" onClick={onToggle} aria-label={toggleLabel}>
            <ToggleIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent side={tooltipSide}>
          {toggleLabel} <kbd className="ml-1 font-mono opacity-70">{shortcut}</kbd>
        </TooltipContent>
      </Tooltip>
      <Separator className="my-2 w-6!" />
      {sections.map(({ id, title, icon: Icon }) => {
        const active = expanded && id === activeId
        return (
          <Tooltip key={id}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={title}
                aria-current={active ? 'true' : undefined}
                onClick={() => onSection(id)}
                className={cn(
                  'relative text-muted-foreground',
                  active && 'bg-maroon/8 text-maroon hover:bg-maroon/12 hover:text-maroon',
                )}
              >
                <Icon />
                {/* Edge marker on the panel side, so "current" doesn't rely on colour alone. */}
                {active && (
                  <span
                    aria-hidden
                    className={cn(
                      'absolute inset-y-1.5 w-0.5 rounded-full bg-maroon',
                      side === 'left' ? '-right-1.5' : '-left-1.5',
                    )}
                  />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side={tooltipSide}>{title}</TooltipContent>
          </Tooltip>
        )
      })}
      {footer && <div className="mt-auto grid justify-items-center gap-1">{footer}</div>}
    </nav>
  )
}
