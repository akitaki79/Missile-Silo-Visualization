import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { PanelSection } from '@/components/PanelSection'
import type { SectionDef } from '@/components/sections'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

interface CollapsibleSectionProps {
  section: SectionDef
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Values inside that differ from their defaults; shown on the header while collapsed. */
  changed: number
  children: ReactNode
}

/** A panel section that starts collapsed and says when its hidden values aren't defaults. */
export function CollapsibleSection({
  section,
  open,
  onOpenChange,
  changed,
  children,
}: CollapsibleSectionProps) {
  const Icon = section.icon
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <PanelSection
        section={section}
        heading={
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              // Ghost buttons tint when aria-expanded (menu style); a section header
              // shouldn't look stuck-hovered.
              className="-mx-2 h-8 w-[calc(100%+1rem)] justify-start gap-2 px-2 text-sm font-semibold aria-expanded:bg-transparent hover:aria-expanded:bg-muted"
            >
              <Icon className="text-muted-foreground" aria-hidden />
              {section.title}
              {!open && changed > 0 && (
                <span className="rounded-sm bg-maroon/8 px-1.5 py-0.5 text-[0.6875rem] font-medium text-maroon">
                  {changed} changed
                </span>
              )}
              <ChevronDown
                className={cn(
                  'ml-auto text-muted-foreground transition-transform duration-200 motion-reduce:transition-none',
                  open && 'rotate-180',
                )}
                aria-hidden
              />
            </Button>
          </CollapsibleTrigger>
        }
      >
        {/* Height animates via Radix's --radix-collapsible-content-height (tw-animate-css). */}
        <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none">
          <div className="grid gap-5 pt-4">{children}</div>
        </CollapsibleContent>
      </PanelSection>
    </Collapsible>
  )
}

/** A labelled group inside a collapsible section ("Reliability", "Show"…). */
export function SubGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2.5 text-xs font-semibold text-foreground">{title}</legend>
      {children}
    </fieldset>
  )
}
