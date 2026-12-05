import { Eye, LocateFixed, Minus, Plus, type LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface MapControlsProps {
  mapRef: RefObject<MapRef | null>
  onFit: () => void
  /** False when the view already frames the base (or there's no base). */
  canFit: boolean
  canZoomIn: boolean
  canZoomOut: boolean
  /** Extra controls below a divider (the Map layers button). */
  children?: ReactNode
}

/** Zoom, fit-to-base and Display, built from shadcn Buttons. The map is always north-up. */
export function MapControls({
  mapRef,
  onFit,
  canFit,
  canZoomIn,
  canZoomOut,
  children,
}: MapControlsProps) {
  return (
    <Card size="sm" className="absolute top-3 right-3 z-10 gap-0 p-1 shadow-md">
      <ControlButton
        icon={Plus}
        label="Zoom in"
        onClick={() => mapRef.current?.zoomIn()}
        disabled={!canZoomIn}
      />
      <ControlButton
        icon={Minus}
        label="Zoom out"
        onClick={() => mapRef.current?.zoomOut()}
        disabled={!canZoomOut}
      />
      <Separator className="my-1" />
      <ControlButton icon={LocateFixed} label="Fit to base" onClick={onFit} disabled={!canFit} />
      {children && (
        <>
          <Separator className="my-1" />
          {children}
        </>
      )}
    </Card>
  )
}

function ControlButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  iconStyle,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled?: boolean
  iconStyle?: CSSProperties
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClick}
          // Soft: these disable themselves when used; focus must stay on the control.
          softDisabled={disabled}
          aria-label={label}
        >
          <Icon style={iconStyle} className="transition-transform" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  )
}

/** Opens the Display settings in the controls panel (basemap, projection, overlays). */
export function DisplayButton({ onClick }: { onClick: () => void }) {
  return <ControlButton icon={Eye} label="Display settings" onClick={onClick} />
}
