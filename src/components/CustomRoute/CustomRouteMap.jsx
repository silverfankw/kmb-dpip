import '@styles/routeMap/routeMap.css'
import { memo, useEffect, useMemo, useState } from 'react'
import { Badge, Button } from '@radix-ui/themes'
import { AlertTriangle, MapPin, Maximize2, Navigation } from 'lucide-react'
import {
    buildStraightPathResult,
    fetchShortestRoadPath,
    formatRouteDistance,
    getStopCoordinates,
} from '@utils/routeMap/routeMapPath'
import { RouteMapCanvas } from '../RouteMap/RouteMapCanvas'

export const CustomRouteMap = memo(function CustomRouteMap({
    stops = [],
    focusedStopRowId = null,
    focusTrigger = 0,
    onSelectStop,
    operator = 'kmb',
    uiMode = 'night',
    language = 'zh',
    text,
}) {
    const [fitTrigger, setFitTrigger] = useState(0)
    const [pathState, setPathState] = useState({
        mode: 'none',
        geojson: null,
        distanceMeters: 0,
        isLoading: false,
    })

    const mappedStops = useMemo(
        () => stops
            .map(entry => {
                const coords = getStopCoordinates(entry.stop)
                return coords ? { ...entry, coords } : null
            })
            .filter(Boolean),
        [stops]
    )

    const missingCoordCount = stops.length - mappedStops.length
    const boundsSignature = useMemo(
        () => mappedStops.map(item => `${item.rowId}:${item.coords.lat.toFixed(6)},${item.coords.lng.toFixed(6)}`).join('|'),
        [mappedStops]
    )

    // Calculate shortest road path between consecutive mapped stops (with straight-line fallback)
    useEffect(() => {
        if (mappedStops.length < 2) {
            setPathState({ mode: 'none', geojson: null, distanceMeters: 0, isLoading: false })
            return undefined
        }

        const points = mappedStops.map(item => item.coords)
        const preview = buildStraightPathResult(points)
        setPathState({
            mode: 'loading',
            geojson: preview.geojson,
            distanceMeters: preview.distanceMeters,
            isLoading: true,
        })

        const abortController = new AbortController()
        const debounceTimer = setTimeout(async () => {
            try {
                const result = await fetchShortestRoadPath(points, { signal: abortController.signal })
                if (abortController.signal.aborted) return

                setPathState({
                    mode: result.mode,
                    geojson: result.geojson,
                    distanceMeters: result.distanceMeters,
                    isLoading: false,
                })
            } catch (error) {
                if (abortController.signal.aborted || error?.name === 'AbortError') {
                    return
                }
                setPathState({
                    mode: 'straight',
                    geojson: preview.geojson,
                    distanceMeters: preview.distanceMeters,
                    isLoading: false,
                })
            }
        }, 200)

        return () => {
            clearTimeout(debounceTimer)
            abortController.abort()
        }
    }, [boundsSignature, mappedStops])

    const formattedDistance = formatRouteDistance(pathState.distanceMeters, language)

    return (
        <aside className="custom-route-map" aria-label={text.mapTitle}>
            <div className="custom-route-map__header">
                <div className="custom-route-map__title-group">
                    <h4 className="custom-route-map__title">
                        <MapPin size={15} aria-hidden="true" />
                        <span>{text.mapTitle}</span>
                    </h4>
                    {mappedStops.length >= 2 && (
                        <Badge
                            size="1"
                            variant="soft"
                            color={pathState.mode === 'road' ? 'sky' : 'amber'}
                        >
                            <Navigation size={11} aria-hidden="true" />
                            <span>
                                {pathState.isLoading
                                    ? text.mapPathCalculating
                                    : pathState.mode === 'road'
                                        ? text.mapPathRoad(formattedDistance)
                                        : text.mapPathStraight(formattedDistance)}
                            </span>
                        </Badge>
                    )}
                </div>
                <Button
                    type="button"
                    size="1"
                    variant="soft"
                    color="gray"
                    disabled={mappedStops.length === 0}
                    onClick={() => setFitTrigger(c => c + 1)}
                >
                    <Maximize2 size={12} aria-hidden="true" />
                    {text.mapFitAll}
                </Button>
            </div>

            <div className="custom-route-map__canvas-wrap">
                <RouteMapCanvas
                    stops={mappedStops}
                    routeGeoJson={pathState.geojson}
                    isDashed={pathState.mode !== 'road'}
                    operator={operator}
                    uiMode={uiMode}
                    language={language}
                    focusedStopId={focusedStopRowId}
                    focusTrigger={focusTrigger}
                    fitTrigger={fitTrigger}
                    onSelectStop={onSelectStop}
                    text={text}
                />
                {mappedStops.length === 0 && (
                    <div className="custom-route-map__overlay-hint">
                        {operator === 'ctb' && stops.length > 0
                            ? text.mapCtbNoCoordsNotice
                            : text.mapEmptyHint}
                    </div>
                )}
            </div>

            {missingCoordCount > 0 && mappedStops.length > 0 && (
                <p className="custom-route-map__notice" role="status">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>{text.mapMissingCoordsNotice(missingCoordCount)}</span>
                </p>
            )}
        </aside>
    )
})
