import { Info } from 'lucide-react'
import { Popover as PopoverPrimitive } from 'radix-ui'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface HintProps {
  /** What the hint is about, for the button's accessible name: "About CEP". */
  label: string
  /** Keep to one short sentence, ≤ 75 characters (HIG: offering-help › Be brief). */
  children: ReactNode
  className?: string
  /** Default "right": beside the (i), so the form it explains stays visible. */
  side?: 'top' | 'right' | 'bottom' | 'left'
  /** Visible text after the icon, e.g. "Open-source data"; icon-only when omitted. */
  text?: string
  align?: 'start' | 'center' | 'end'
}

const OPEN_DELAY = 250
const CLOSE_DELAY = 120

// One hint at a time (HIG: popovers › Show one popover at a time).
let closeActive: (() => void) | null = null

/**
 * Explanation kept out of the layout: an (i) that shows the hint on hover and keeps it
 * open when clicked (a "toggletip"). Click again, click outside or press Escape to close.
 * Keyboard (Enter/Space) and touch (tap toggles) work too. Never takes focus.
 */
export function Hint({
  label,
  children,
  className,
  side = 'right',
  text,
  align = 'center',
}: HintProps) {
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const close = useCallback(() => {
    window.clearTimeout(timer.current)
    setPinned(false)
    setHovered(false)
  }, [])

  const open = hovered || pinned
  useEffect(() => {
    if (!open) return
    if (closeActive && closeActive !== close) closeActive()
    closeActive = close
    return () => {
      if (closeActive === close) closeActive = null
    }
  }, [open, close])

  const hover = (on: boolean) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHovered(on), on ? OPEN_DELAY : CLOSE_DELAY)
  }

  return (
    <Popover open={open} onOpenChange={(o) => !o && close()}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-expanded={open}
          onPointerEnter={(e) => e.pointerType === 'mouse' && hover(true)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hover(false)}
          onClick={(e) => {
            // Radix would toggle on click; we pin/unpin instead so hover-then-click keeps it.
            e.preventDefault()
            if (pinned) close()
            else {
              window.clearTimeout(timer.current)
              setPinned(true)
            }
          }}
          className={cn(
            // 20 px visible, 24 px hit area (after:) — above the 20 px desktop minimum.
            "relative inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none after:absolute after:-inset-0.5 after:content-[''] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:text-foreground",
            text && 'h-6 w-auto gap-1.5 rounded-md px-1 hover:bg-muted aria-expanded:bg-muted',
            className,
          )}
        >
          <Info className="size-3.5 shrink-0" aria-hidden />
          {text && <span className="text-xs font-medium text-foreground">{text}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={6}
        collisionPadding={12}
        // Never steal focus: a hover hint must not pull the caret out of a field.
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerEnter={(e) => e.pointerType === 'mouse' && hover(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && hover(false)}
        className="w-auto max-w-80 px-3 py-2 text-xs leading-relaxed text-balance"
      >
        {/* One flow of text: the popover lays out its children as a column. */}
        <div>{children}</div>
        {/* Points at the (i) it came from (HIG: popovers › Position popovers appropriately). */}
        <PopoverPrimitive.Arrow width={12} height={6} className="fill-popover" />
      </PopoverContent>
    </Popover>
  )
}
