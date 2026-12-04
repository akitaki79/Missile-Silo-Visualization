import { Lock } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Hint } from '@/components/Hint'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface UnitInputProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** Shown inside the right edge, e.g. "m". */
  unit?: string
  error?: string
  /** Explanation, shown on demand from an (i) next to the label rather than as body text. */
  hint?: ReactNode
  inputMode?: ComponentProps<'input'>['inputMode']
  /**
   * Locked to a preset: read-only with a lock icon, and this text for screen readers.
   * Clicking or typing in it calls onUnlock (switches to Custom, keeping the value).
   */
  locked?: string
  onUnlock?: () => void
}

/**
 * Labelled text input with an optional unit suffix and inline error.
 * Uses type="text" + inputMode rather than type="number", so partial entries
 * like "0." aren't silently dropped; validation happens in the reducer.
 * Errors stay inline (they must be seen); hints live behind an (i).
 */
export function UnitInput({
  label,
  value,
  onChange,
  unit,
  error,
  hint,
  inputMode = 'decimal',
  locked,
  onUnlock,
}: UnitInputProps) {
  const id = useId()
  const errorId = `${id}-error`
  const lockId = `${id}-lock`

  return (
    <div className="grid gap-1.5">
      <div className="flex min-h-5 items-center gap-1">
        <Label htmlFor={id} className="text-xs font-medium">
          {label}
        </Label>
        {hint && <Hint label={`About ${label}`}>{hint}</Hint>}
      </div>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : locked ? lockId : undefined}
          readOnly={Boolean(locked)}
          onPointerDown={locked ? onUnlock : undefined}
          onKeyDown={
            locked
              ? (e) => {
                  // Typing or deleting means "edit": unlock (Tab/arrows just move focus).
                  if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete')
                    onUnlock?.()
                }
              : undefined
          }
          className={cn(
            'bg-card tabular-nums',
            unit && 'pr-11',
            locked && 'cursor-pointer bg-muted/60 pl-8 text-foreground/80',
          )}
        />
        {locked && (
          <>
            <Lock
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <span id={lockId} className="sr-only">
              {locked}
            </span>
          </>
        )}
        {unit && (
          <span className="pointer-events-none absolute inset-y-px right-px flex w-9 items-center justify-center border-l border-input text-xs text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
