import { useEffect, useRef, useState, type ReactNode } from 'react'
import { RotateCcw, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

const UNDO_MS = 10_000

/**
 * A reset button that turns into its own Undo for 10 s after use (no toast). The same
 * element keeps keyboard focus. Undo is offered only while nothing has changed since.
 */
export function UndoableResetButton({
  label,
  changed,
  onReset,
  doneMessage,
}: {
  label: string
  /** Values differing from the defaults; the button is inactive at 0. */
  changed: number
  /** Resets, and returns the function that puts the previous values back. */
  onReset: () => () => void
  /** Announced to screen readers after a reset. */
  doneMessage: string
}) {
  const [undo, setUndo] = useState<(() => void) | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Once anything changes again, the snapshot no longer matches: no Undo.
  const canUndo = undo !== null && changed === 0

  function click() {
    window.clearTimeout(timer.current)
    if (canUndo) {
      undo()
      setUndo(null)
      return
    }
    const restore = onReset()
    setUndo(() => restore)
    timer.current = window.setTimeout(() => setUndo(null), UNDO_MS)
  }

  let badge: ReactNode = null
  if (!canUndo && changed > 0)
    badge = (
      <span className="ml-1 rounded-sm bg-maroon/8 px-1.5 text-[0.6875rem] font-medium text-maroon tabular-nums">
        {changed} changed
      </span>
    )

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={click}
        softDisabled={!canUndo && changed === 0}
        aria-label={
          canUndo
            ? `Undo: ${label.toLowerCase()}`
            : changed === 0
              ? `${label} (all values are at their defaults)`
              : `${label} (${changed} changed)`
        }
      >
        {canUndo ? <Undo2 data-icon="inline-start" /> : <RotateCcw data-icon="inline-start" />}
        {canUndo ? 'Undo' : label}
        {badge}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {canUndo ? doneMessage : ''}
      </span>
    </>
  )
}
