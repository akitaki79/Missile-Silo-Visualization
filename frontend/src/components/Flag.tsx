import { CN, RU, US } from 'country-flag-icons/react/3x2'
import { cn } from '@/lib/utils'

// Only the countries with base files: named imports keep the bundle small.
const FLAGS: Record<string, typeof CN> = {
  CN,
  RU,
  US,
}

/**
 * Country flag as an SVG (emoji flags don't render on Windows). Decorative: the country
 * name is always written next to it, so it's hidden from screen readers.
 */
export function Flag({ code, className }: { code?: string; className?: string }) {
  const Svg = code ? FLAGS[code] : undefined
  if (!Svg) return null
  return (
    <Svg
      aria-hidden
      className={cn(
        // size-auto opts out of shadcn's "[&_svg:not([class*='size-'])]:size-4" (Select,
        // Button…), which squashed the 3:2 flag into a 16×16 box; h-3/w-[18px] then win.
        'inline-block size-auto h-3 w-[1.125rem] shrink-0 rounded-[2px] ring-1 ring-foreground/15',
        className,
      )}
    />
  )
}
