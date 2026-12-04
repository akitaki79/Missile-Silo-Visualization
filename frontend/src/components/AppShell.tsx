import { PanelLeftOpen, PanelRightOpen } from 'lucide-react'
import { useRef, type ReactNode, type TransitionEvent } from 'react'
import { PanelRail } from '@/components/PanelRail'
import type { SectionDef } from '@/components/sections'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { PanelState, Side } from '@/hooks/usePanelState'
import { cn } from '@/lib/utils'

/** Content width beside the 44 px rail (the rail is always shown on desktop). */
const WIDTH: Record<Side, number> = { left: 360, right: 330 }
const RAIL_WIDTH = 44

interface PanelSlot {
  title: string
  content: ReactNode
  sections: SectionDef[]
  /** Rail click: called first (e.g. open a collapsed section, or pick a tab). */
  onSection?: (id: string) => void
  /** Scroll the panel to the clicked section's element (false for tabbed panels). */
  scrollToSection?: boolean
  /** Section or tab currently shown; highlighted on the rail. */
  activeId: string | null
  /** Pinned to the bottom of the rail. */
  railFooter?: ReactNode
}

interface AppShellProps {
  panels: PanelState
  left: PanelSlot
  right: PanelSlot
  /** Called once a panel finishes opening/closing, so the map can re-measure. */
  onLayoutChange: () => void
  /** The map area. */
  children: ReactNode
}

/**
 * Desktop (≥1024px): three columns; panels animate between full width and a
 * 44px rail, pushing the map. Mobile: full-screen map, panels as Sheets on top.
 */
export function AppShell({ panels, left, right, onLayoutChange, children }: AppShellProps) {
  // Section a rail click asked for; scrolled to once the panel has finished opening.
  const pendingSection = useRef<string | null>(null)

  function afterTransition() {
    onLayoutChange()
    const id = pendingSection.current
    pendingSection.current = null
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (!panels.isDesktop) {
    return (
      <div className="relative h-dvh overflow-hidden">
        <main className="absolute inset-0">{children}</main>
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
          <FloatingButton
            icon={PanelLeftOpen}
            label="Open controls"
            onClick={() => panels.setOpen('left', true)}
          />
          <FloatingButton
            icon={PanelRightOpen}
            label="Open results panel"
            onClick={() => panels.setOpen('right', true)}
          />
        </div>
        {(['left', 'right'] as const).map((side) => {
          const slot = side === 'left' ? left : right
          return (
            <Sheet key={side} open={panels[side]} onOpenChange={(o) => panels.setOpen(side, o)}>
              <SheetContent
                side={side}
                showCloseButton={false}
                aria-describedby={undefined}
                // Focus the sheet itself, not its first button: that button's tooltip would
                // otherwise pop open over the title on every open. Focus stays trapped inside.
                onOpenAutoFocus={(e) => {
                  e.preventDefault()
                  ;(e.currentTarget as HTMLElement | null)?.focus()
                }}
                className="max-w-[calc(100vw-1rem)] gap-0 bg-background p-0 data-[side=left]:w-[404px] data-[side=right]:w-[374px] data-[side=left]:sm:max-w-none data-[side=right]:sm:max-w-none"
              >
                <SheetTitle className="sr-only">{slot.title}</SheetTitle>
                {/* Same rail as on desktop, so views switch the same way on a phone. */}
                <div
                  className={cn('flex h-full', side === 'left' ? 'flex-row' : 'flex-row-reverse')}
                >
                  <PanelRail
                    side={side}
                    sections={slot.sections}
                    expanded
                    activeId={slot.activeId}
                    noun={side === 'left' ? 'controls' : 'results panel'}
                    shortcut={side === 'left' ? '[' : ']'}
                    onToggle={() => panels.setOpen(side, false)}
                    onSection={(id) => slot.onSection?.(id)}
                    footer={slot.railFooter}
                  />
                  <div className={cn('min-w-0 flex-1', side === 'left' ? 'border-l' : 'border-r')}>
                    {slot.content}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          )
        })}
      </div>
    )
  }

  const panel = (side: Side) => {
    const slot = side === 'left' ? left : right
    const open = panels[side]
    const width = RAIL_WIDTH + (open ? WIDTH[side] : 0)
    const goTo = (id: string) => {
      slot.onSection?.(id)
      if (slot.scrollToSection === false) {
        if (!open) panels.setOpen(side, true)
        return
      }
      if (open) {
        // Let a just-opened collapsible lay out first.
        requestAnimationFrame(() =>
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        )
      } else {
        pendingSection.current = id
        panels.setOpen(side, true)
      }
    }
    return (
      <aside
        aria-label={slot.title}
        style={{ width }}
        onTransitionEnd={(e: TransitionEvent) => {
          if (e.target === e.currentTarget && e.propertyName === 'width') afterTransition()
        }}
        className={cn(
          'relative z-20 flex shrink-0 overflow-hidden bg-background transition-[width] duration-200 ease-out motion-reduce:transition-none',
          side === 'left' ? 'flex-row border-r' : 'flex-row-reverse border-l',
        )}
      >
        <PanelRail
          side={side}
          sections={slot.sections}
          expanded={open}
          activeId={slot.activeId}
          noun={side === 'left' ? 'controls' : 'results panel'}
          shortcut={side === 'left' ? '[' : ']'}
          onToggle={() => panels.setOpen(side, !open)}
          onSection={goTo}
          footer={slot.railFooter}
        />
        {/* Fixed-width box so content is revealed, not reflowed, during the animation. */}
        <div
          style={{ width: WIDTH[side] }}
          className={cn('h-full shrink-0', side === 'left' ? 'border-l' : 'border-r')}
          hidden={!open}
        >
          {open && slot.content}
        </div>
      </aside>
    )
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      {panel('left')}
      <main className="relative min-w-0 flex-1">{children}</main>
      {panel('right')}
    </div>
  )
}

function FloatingButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof PanelLeftOpen
  label: string
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          // size-9 (36px) matches the map-control column on the right, so the stats strip
          // centred between them has equal gaps on both sides.
          className="size-9 bg-card shadow-md"
          onClick={onClick}
          aria-label={label}
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}
