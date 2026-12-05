import circle from '@turf/circle'
import type { ExpressionSpecification, SkySpecification, StyleSpecification } from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Map, {
  Layer,
  Popup,
  ScaleControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from 'react-map-gl/maplibre'
import { DisplayButton, MapControls } from '@/components/map/MapControls'
import { MapLegend } from '@/components/map/MapLegend'
import {
  BASEMAPS,
  DEFAULT_MAP_OPTIONS,
  FIT_PADDING,
  GLYPHS_URL,
  LABEL_FONT,
  VOLLEY_COLOR_SLOTS,
} from '@/config/defaults'
import type { DisplayImpact, SiloDisplayState } from '@/hooks/useSimulation'
import { bounds, distanceM, impactsToGeoJSON, rings, silosToGeoJSON } from '@/lib/geo'
import { maplibregl } from '@/lib/maplibre'
import { cn } from '@/lib/utils'
import type { Base, BasemapId, MapOptions } from '@/types'

interface MapViewProps {
  base: Base | null
  /** Parsed CEP for the CEP circles around silos; undefined while invalid. */
  cepM?: number
  options: MapOptions
  /** Open the Display settings (in the controls panel). */
  onOpenDisplay: () => void
  /** Per-silo simulation state (index-aligned with base.silos); null before a run. */
  siloStates: SiloDisplayState[] | null
  impacts: DisplayImpact[]
  /** Lethal radius the current run used, for the impact hover ring. */
  runLethalRadiusM?: number
  /** CEP the current run used, for the hover CEP circle. */
  runCepM?: number
  /** Number of volleys with impacts on screen, for the legend. */
  volleysShown: number
  /** Bump to make the map re-measure its container (after panel transitions). */
  resizeSignal: number
  /** Overlays rendered above the map, e.g. the stats strip. */
  children?: ReactNode
}

type Hovered =
  | { kind: 'silo'; id: string; lat: number; lon: number; state: string }
  | { kind: 'impact'; impact: DisplayImpact }

const BASEMAP_IDS = Object.keys(BASEMAPS) as BasemapId[]
const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
/**
 * Fit padding sized to the map box. The stats strip floats over the top edge and the
 * legend (up to ~230 px tall once a run has impacts) over the bottom-left, so silos are
 * kept clear of both. Each side is capped to a share of the box: on a narrow map a fixed
 * padding can exceed the canvas, and MapLibre then refuses to fit at all.
 */
function fitPadding(el: HTMLElement | undefined) {
  const w = el?.clientWidth ?? 800
  const h = el?.clientHeight ?? 800
  const side = Math.min(FIT_PADDING, w * 0.12)
  return {
    top: Math.min(FIT_PADDING + 48, h * 0.18),
    bottom: Math.min(240, h * 0.28),
    left: side,
    right: side,
  }
}
const FIT_MAX_ZOOM = 13
const SILO_STATE_LABEL: Record<string, string> = {
  intact: 'Intact',
  destroyed: 'Destroyed',
  untargeted: 'Intact · not targeted this volley',
}

export function MapView({
  base,
  cepM,
  options,
  onOpenDisplay,
  siloStates,
  impacts,
  runLethalRadiusM,
  runCepM,
  volleysShown,
  resizeSignal,
  children,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null)
  const [ready, setReady] = useState(false)
  const [hovered, setHovered] = useState<Hovered | null>(null)
  // What the view controls could change right now, so each is enabled only when useful.
  const [view, setView] = useState({ minZoom: false, maxZoom: false, fitted: false })
  const fitting = useRef(false)
  const colors = useThemeColors()
  const reduceMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )
  const bottomRightInset = useCornerHeight(mapRef, ready, '.maplibregl-ctrl-bottom-right')

  // Basemaps live in the base style; switching only toggles visibility, so
  // the silo layers added by <Source>/<Layer> are never torn down.
  const mapStyle = useMemo<StyleSpecification>(
    () => ({
      version: 8,
      glyphs: GLYPHS_URL,
      sources: Object.fromEntries(
        BASEMAP_IDS.map((id) => {
          const { tiles, tileSize, maxzoom, attribution } = BASEMAPS[id]
          return [`basemap-${id}`, { type: 'raster', tiles, tileSize, maxzoom, attribution }]
        }),
      ),
      layers: [
        { id: 'background', type: 'background', paint: { 'background-color': colors.background } },
        ...BASEMAP_IDS.map((id) => ({
          id: `basemap-${id}`,
          type: 'raster' as const,
          source: `basemap-${id}`,
          layout: {
            visibility:
              id === DEFAULT_MAP_OPTIONS.basemap ? ('visible' as const) : ('none' as const),
          },
        })),
      ],
    }),
    [colors.background],
  )

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const id of BASEMAP_IDS) {
      map
        .getMap()
        .setLayoutProperty(
          `basemap-${id}`,
          'visibility',
          id === options.basemap ? 'visible' : 'none',
        )
    }
  }, [options.basemap, ready])

  const fitToBase = useCallback(
    (animate = true) => {
      if (!base) return
      const map = mapRef.current
      fitting.current = true
      map?.fitBounds(bounds(base.silos), {
        padding: fitPadding(map.getContainer()),
        maxZoom: FIT_MAX_ZOOM,
        duration: animate ? 700 : 0,
      })
    },
    [base],
  )

  // Auto-fit whenever the selected base changes. Jump on the first fit, animate after.
  const hasFitOnce = useRef(false)
  useEffect(() => {
    if (!ready || !base) return
    fitToBase(hasFitOnce.current)
    hasFitOnce.current = true
  }, [ready, base, fitToBase])

  useEffect(() => {
    mapRef.current?.resize()
  }, [resizeSignal])

  const silos = useMemo(
    () => (base ? silosToGeoJSON(base.silos, siloStates) : EMPTY_FC),
    [base, siloStates],
  )
  // CEP circles: around each silo (the aim point); half of the warheads aimed there land inside.
  const cepRings = useMemo(
    () => (base && options.showCep && cepM ? rings(base.silos, cepM) : EMPTY_FC),
    [base, options.showCep, cepM],
  )
  // Lethal radius: around each detonation of the run (duds don't count), coloured by volley.
  const lethalRings = useMemo(() => {
    if (!options.showRings || !runLethalRadiusM) return EMPTY_FC
    const detonations = impacts
      .filter((m) => !m.dud)
      .map((m) => ({
        lat: m.lat,
        lon: m.lon,
        props: { slot: Math.min(m.volley, VOLLEY_COLOR_SLOTS + 1) },
      }))
    return rings(detonations, runLethalRadiusM, 32)
  }, [impacts, options.showRings, runLethalRadiusM])
  const impactsFc = useMemo(
    () => (options.showImpacts ? impactsToGeoJSON(impacts, VOLLEY_COLOR_SLOTS) : EMPTY_FC),
    [impacts, options.showImpacts],
  )
  const impactByKey = useMemo(() => new globalThis.Map(impacts.map((m) => [m.key, m])), [impacts])

  // Hovering an impact: its lethal-radius circle and a line back to its aim point.
  const hoverImpact = hovered?.kind === 'impact' ? hovered.impact : null
  const missM = hoverImpact
    ? distanceM(hoverImpact, { lat: hoverImpact.aimLat, lon: hoverImpact.aimLon })
    : 0
  const hoverGeometry = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!hoverImpact) return EMPTY_FC
    const features: GeoJSON.Feature[] = [
      {
        type: 'Feature',
        properties: { kind: 'aim' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [hoverImpact.lon, hoverImpact.lat],
            [hoverImpact.aimLon, hoverImpact.aimLat],
          ],
        },
      },
    ]
    if (runLethalRadiusM)
      features.push(
        circle([hoverImpact.lon, hoverImpact.lat], runLethalRadiusM / 1000, {
          steps: 64,
          units: 'kilometers',
          properties: { kind: 'lethal' },
        }),
      )
    // CEP around the silo it was aimed at: half of the warheads aimed there land inside.
    if (runCepM)
      features.push(
        circle([hoverImpact.aimLon, hoverImpact.aimLat], runCepM / 1000, {
          steps: 64,
          units: 'kilometers',
          properties: { kind: 'cep' },
        }),
      )
    return { type: 'FeatureCollection', features }
  }, [hoverImpact, runLethalRadiusM, runCepM])

  const onMouseMove = useCallback(
    (e: MapLayerMouseEvent) => {
      const f = e.features?.[0]
      if (!f) return setHovered(null)
      if (f.layer.id === 'impacts-circle') {
        const impact = impactByKey.get(String(f.properties.key))
        setHovered((prev) =>
          prev?.kind === 'impact' && prev.impact.key === impact?.key
            ? prev
            : impact
              ? { kind: 'impact', impact }
              : null,
        )
      } else {
        const p = f.properties as { id: string; lat: number; lon: number; state: string }
        setHovered((prev) =>
          prev?.kind === 'silo' && prev.id === p.id && prev.state === p.state
            ? prev
            : { kind: 'silo', ...p },
        )
      }
    },
    [impactByKey],
  )

  const volleyColor: ExpressionSpecification = [
    'match',
    ['get', 'slot'],
    1,
    colors.viz1,
    2,
    colors.viz2,
    3,
    colors.viz3,
    colors.vizOther,
  ]

  return (
    <div
      className={cn(
        // @container: overlays (stats strip) adapt to the map's width, not the window's.
        '@container relative size-full bg-map-space',
        options.greyscale && '[&_.maplibregl-canvas]:grayscale',
      )}
    >
      <Map
        ref={mapRef}
        mapLib={maplibregl}
        mapStyle={mapStyle}
        projection={options.projection}
        sky={SKY}
        initialViewState={{ longitude: 0, latitude: 20, zoom: 1.5 }}
        onLoad={(e) => {
          e.target.touchZoomRotate.disableRotation()
          e.target.keyboard.disableRotation()
          // Dev builds only (stripped from production): lets browser tests drive the map.
          if (import.meta.env.DEV) (window as unknown as { __map?: unknown }).__map = e.target
          setReady(true)
        }}
        // A user gesture (not our own fit) means the view is no longer the fitted one.
        // Any move that isn't our own fit (a gesture, or a zoom/north button) leaves the
        // fitted view; a gesture also cancels a fit still animating.
        onMoveStart={(e) => {
          if (e.originalEvent) fitting.current = false
          if (!fitting.current) setView((v) => (v.fitted ? { ...v, fitted: false } : v))
        }}
        onMoveEnd={(e) => {
          const map = e.target
          const zoom = map.getZoom()
          const next = {
            minZoom: zoom <= map.getMinZoom() + 1e-3,
            maxZoom: zoom >= map.getMaxZoom() - 1e-3,
            fitted: fitting.current,
          }
          fitting.current = false
          setView((v) =>
            v.minZoom === next.minZoom && v.maxZoom === next.maxZoom && v.fitted === next.fitted
              ? v
              : next,
          )
        }}
        // The box changed (panel opened/closed): the old fit no longer frames the field.
        onResize={() => setView((v) => (v.fitted ? { ...v, fitted: false } : v))}
        interactiveLayerIds={['impacts-circle', 'silos-circle']}
        onMouseMove={onMouseMove}
        onMouseLeave={() => setHovered(null)}
        cursor={hovered ? 'pointer' : 'grab'}
        // Always expanded (Esri's terms ask for visible attribution). On narrow maps it wraps
        // across the full width, so the legend is lifted clear of it (useCornerHeight).
        attributionControl={{ compact: false }}
        // North-up and flat only: there's no visible way to rotate or tilt, so no gesture does.
        dragRotate={false}
        touchPitch={false}
        pitchWithRotate={false}
        maxPitch={0}
        style={{ position: 'absolute', inset: 0 }}
      >
        <Source id="cep-rings" type="geojson" data={cepRings}>
          {/* Light casing under the dashes so they read on satellite and light basemaps. */}
          <Layer
            id="cep-casing"
            type="line"
            paint={{ 'line-color': colors.background, 'line-width': 3, 'line-opacity': 0.7 }}
          />
          <Layer
            id="cep-line"
            type="line"
            paint={{
              'line-color': colors.ring,
              'line-width': 1.5,
              'line-dasharray': [2, 1.5],
              'line-opacity': 1,
            }}
          />
        </Source>
        <Source id="lethal-rings" type="geojson" data={lethalRings}>
          <Layer
            id="lethal-fill"
            type="fill"
            paint={{ 'fill-color': volleyColor, 'fill-opacity': 0.07 }}
          />
          <Layer
            id="lethal-line"
            type="line"
            paint={{ 'line-color': volleyColor, 'line-width': 1, 'line-opacity': 0.75 }}
          />
        </Source>

        <Source id="silos" type="geojson" data={silos}>
          <Layer
            id="silos-circle"
            type="circle"
            paint={{
              'circle-color': [
                'match',
                ['get', 'state'],
                'destroyed',
                colors.siloDestroyed,
                'untargeted',
                colors.siloUntargeted,
                colors.silo,
              ],
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 3, 10, 5.5, 14, 8],
              // Intact → destroyed fades rather than snapping (skipped under reduced motion).
              'circle-color-transition': { duration: reduceMotion ? 0 : 400, delay: 0 },
              'circle-stroke-color': colors.siloStroke,
              'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 12, 1.5],
            }}
          />
          <Layer
            id="silos-label"
            type="symbol"
            layout={{
              visibility: options.showLabels ? 'visible' : 'none',
              'text-field': ['get', 'id'],
              'text-font': LABEL_FONT,
              'text-size': 11,
              'text-offset': [0, 0.9],
              'text-anchor': 'top',
              'text-allow-overlap': false,
            }}
            paint={{
              'text-color': colors.label,
              'text-halo-color': colors.labelHalo,
              'text-halo-width': 1.5,
            }}
          />
        </Source>

        <Source id="impact-hover" type="geojson" data={hoverGeometry}>
          <Layer
            id="impact-hover-fill"
            type="fill"
            filter={['==', ['get', 'kind'], 'lethal']}
            paint={{ 'fill-color': colors.label, 'fill-opacity': 0.08 }}
          />
          <Layer
            id="impact-hover-lethal"
            type="line"
            filter={['==', ['get', 'kind'], 'lethal']}
            paint={{ 'line-color': colors.label, 'line-width': 1.5 }}
          />
          <Layer
            id="impact-hover-cep-casing"
            type="line"
            filter={['==', ['get', 'kind'], 'cep']}
            paint={{ 'line-color': colors.background, 'line-width': 3.5, 'line-opacity': 0.8 }}
          />
          <Layer
            id="impact-hover-cep"
            type="line"
            filter={['==', ['get', 'kind'], 'cep']}
            paint={{ 'line-color': colors.ring, 'line-width': 2, 'line-dasharray': [2, 1.5] }}
          />
          <Layer
            id="impact-hover-aim"
            type="line"
            filter={['==', ['get', 'kind'], 'aim']}
            paint={{ 'line-color': colors.label, 'line-width': 1.5, 'line-dasharray': [1, 1.5] }}
          />
        </Source>

        <Source id="impacts" type="geojson" data={impactsFc}>
          <Layer
            id="impacts-circle"
            type="circle"
            paint={{
              // Duds (warhead failures) are hollow; detonations are filled.
              'circle-color': ['case', ['get', 'dud'], 'rgba(0,0,0,0)', volleyColor],
              'circle-stroke-color': ['case', ['get', 'dud'], volleyColor, colors.siloStroke],
              'circle-stroke-width': ['case', ['get', 'dud'], 1.5, 0.75],
              // Kept well under the silo radius: impacts land within ~1 px of the aim point
              // at field zoom, so larger dots hid the silo's state colour underneath.
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 1, 10, 1.75, 14, 3.5],
            }}
          />
        </Source>

        {hovered?.kind === 'silo' && (
          <Popup
            longitude={hovered.lon}
            latitude={hovered.lat}
            anchor="bottom"
            offset={12}
            closeButton={false}
            closeOnClick={false}
          >
            <p className="text-sm font-semibold">{hovered.id}</p>
            {siloStates && (
              <p className="text-xs">{SILO_STATE_LABEL[hovered.state] ?? hovered.state}</p>
            )}
            <p className="text-xs text-muted-foreground tabular-nums">
              {hovered.lat.toFixed(5)}°, {hovered.lon.toFixed(5)}°
            </p>
          </Popup>
        )}
        {hoverImpact && (
          <Popup
            longitude={hoverImpact.lon}
            latitude={hoverImpact.lat}
            // Open away from the aim point: the popup mustn't cover what it explains.
            anchor={hoverImpact.aimLat > hoverImpact.lat ? 'top' : 'bottom'}
            offset={10}
            closeButton={false}
            closeOnClick={false}
          >
            <p className="text-sm font-semibold">
              Volley {hoverImpact.volley} · aimed at {hoverImpact.aimId}
            </p>
            <p className="text-xs tabular-nums">
              Miss distance {Math.round(missM)}&nbsp;m
              {runCepM !== undefined && (
                <span className="text-muted-foreground">
                  {' '}
                  ({missM <= runCepM ? 'inside' : 'outside'} the {runCepM}&nbsp;m CEP)
                </span>
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {hoverImpact.dud
                ? 'Warhead failure: landed, did not detonate'
                : hoverImpact.killedIds.length
                  ? `Destroyed ${hoverImpact.killedIds.join(', ')}`
                  : 'Detonated, no silo within lethal radius'}
            </p>
          </Popup>
        )}

        {/* Stacked above the attribution in the same corner, so the two can never overlap. */}
        <ScaleControl position="bottom-right" unit="metric" maxWidth={120} />
      </Map>

      <MapControls
        mapRef={mapRef}
        onFit={() => fitToBase()}
        canFit={base !== null && !view.fitted}
        canZoomIn={!view.maxZoom}
        canZoomOut={!view.minZoom}
      >
        <DisplayButton onClick={onOpenDisplay} />
      </MapControls>
      <MapLegend
        bottomOffset={bottomRightInset + 8}
        showSimStates={siloStates !== null}
        volleys={options.showImpacts ? volleysShown : 0}
        showCep={options.showCep && cepM !== undefined}
        showLethal={options.showRings}
      />
      {children}
    </div>
  )
}

/**
 * Atmosphere glow around the globe (MapLibre sky). It fades out as you zoom in, where the
 * globe blends into a flat map anyway; mercator ignores it.
 */
const SKY: SkySpecification = {
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
}

/** Map paint colours come from CSS variables so the theme stays in index.css. */
function useThemeColors() {
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement)
    const v = (name: string) => css.getPropertyValue(name).trim()
    return {
      background: v('--background'),
      silo: v('--map-silo'),
      siloDestroyed: v('--map-silo-destroyed'),
      siloUntargeted: v('--map-silo-untargeted'),
      siloStroke: v('--map-silo-stroke'),
      ring: v('--map-ring'),
      label: v('--map-label'),
      labelHalo: v('--map-label-halo'),
      viz1: v('--viz-1'),
      viz2: v('--viz-2'),
      viz3: v('--viz-3'),
      vizOther: v('--viz-other'),
    }
  }, [])
}

/**
 * Height of a MapLibre control corner (scale + attribution). On narrow maps the
 * attribution wraps across the whole width, so overlays at the bottom-left sit above it.
 */
function useCornerHeight(
  mapRef: React.RefObject<MapRef | null>,
  ready: boolean,
  selector: string,
): number {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const el = ready ? mapRef.current?.getContainer().querySelector<HTMLElement>(selector) : null
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [mapRef, ready, selector])
  return height
}
