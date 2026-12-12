import '@styles/routeMap/routeMap.css'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, IconButton } from '@radix-ui/themes'
import { AlertTriangle, Crosshair, Map as MapIcon, Maximize2, Navigation, X } from 'lucide-react'
import {
    buildStraightPathResult,
    formatRouteDistance,
    getStopCoordinates,
    resolveRoutePath,
} from '@utils/routeMap/routeMapPath'
import { RouteMapCanvas } from './RouteMapCanvas'
import { getAppTextConfig, getCustomRouteConfig } from '../sharedComponentConfig'

export const SimulatorRouteMap = memo(function SimulatorRouteMap({
    routeDetail = null,
    currentStopIndex = 0,
    operator = 'kmb',
    uiMode = 'night',
    language = 'zh',
    onSelectStopIndex,
    onClose,
}) {
    const appText = getAppTextConfig(language)
    const customText = getCustomRouteConfig(language)
    const [fitTrigger, setFitTrigger] = useState(0)
    const [focusTrigger, setFocusTrigger] = useState(0)
    const lastAutoStopRef = useRef(null)

    const [pathState, setPathState] = useState({
        mode: 'none',
        geojson: null,
        distanceMeters: 0,
        isLoading: false,
    })

    const rawStops = useMemo(
        () => (Array.isArray(routeDetail?.stops) ? routeDetail.stops : []),
        [routeDetail]
    )

    const baseMappedStops = useMemo(
        () => rawStops
            .map((stop, index) => {
                const coords = getStopCoordinates(stop)
                if (!coords) return null
                return {
                    rowId: String(index),
                    stopIndex: index,
                    stopNumber: index + 1,
                    stop,
                    coords,
                }
            })
            .filter(Boolean),
        [rawStops]
    )

    const mappedStops = useMemo(
        () => baseMappedStops.map(entry => ({
            ...entry,
            state: entry.stopIndex === currentStopIndex
                ? 'active'
                : entry.stopIndex < currentStopIndex
                    ? 'passed'
                    : 'upcoming',
        })),
        [baseMappedStops, currentStopIndex]
    )

    const missingCoordCount = rawStops.length - mappedStops.length
    const isOfficial = Boolean(routeDetail?.route && !routeDetail?.customId)
    const routeSignature = useMemo(() => {
        if (!routeDetail?.route) return ''
        return [
            operator,
            routeDetail.route,
            routeDetail.bound,
            routeDetail.service_type,
            routeDetail.customId,
            rawStops.length,
        ].filter(Boolean).join(':')
    }, [operator, routeDetail, rawStops.length])

    useEffect(() => {
        if (!routeDetail?.route) {
            setPathState({ mode: 'none', geojson: null, distanceMeters: 0, isLoading: false })
            return undefined
        }

        const mappedPoints = baseMappedStops.map(item => item.coords)
        const preview = mappedPoints.length >= 2 ? buildStraightPathResult(mappedPoints) : null

        setPathState({
            mode: preview ? 'loading' : 'none',
            geojson: preview?.geojson ?? null,
            distanceMeters: preview?.distanceMeters ?? 0,
            isLoading: true,
        })

        const controller = new AbortController()
        resolveRoutePath(
            { isOfficial, operator, routeDetail, stops: rawStops },
            { signal: controller.signal }
        )
            .then(result => {
                if (controller.signal.aborted) return
                setPathState({
                    mode: result.mode,
                    geojson: result.geojson,
                    distanceMeters: result.distanceMeters,
                    isLoading: false,
                })
            })
            .catch(error => {
                if (controller.signal.aborted || error?.name === 'AbortError') return
                setPathState({
                    mode: preview ? 'straight' : 'none',
                    geojson: preview?.geojson ?? null,
                    distanceMeters: preview?.distanceMeters ?? 0,
                    isLoading: false,
                })
            })

        return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [routeSignature])

    // Auto-pan to the active stop when the user steps forward/backward
    useEffect(() => {
        if (!routeSignature) {
            lastAutoStopRef.current = null
            return undefined
        }
        const key = `${routeSignature}#${currentStopIndex}`
        const shouldPan = Boolean(lastAutoStopRef.current && lastAutoStopRef.current !== key)
        lastAutoStopRef.current = key
        if (!shouldPan) return undefined

        const timer = window.setTimeout(() => {
            setFocusTrigger(c => c + 1)
        }, 120)
        return () => window.clearTimeout(timer)
    }, [routeSignature, currentStopIndex])

    const handleSelectStop = useCallback((_, entry) => {
        if (typeof entry?.stopIndex === 'number') {
            onSelectStopIndex?.(entry.stopIndex)
        }
    }, [onSelectStopIndex])

    const formattedDistance = formatRouteDistance(pathState.distanceMeters, language)
    const hasRoute = Boolean(routeDetail?.route)
    const hasPath = Boolean(pathState.geojson?.features?.length)

    const badgeColor = pathState.mode === 'official'
        ? (operator === 'ctb' ? 'amber' : 'crimson')
        : pathState.mode === 'road'
            ? 'sky'
            : 'amber'

    const badgeLabel = pathState.isLoading
        ? customText.mapPathCalculating
        : pathState.mode === 'official'
            ? appText.routeMapOfficialPath(formattedDistance)
            : pathState.mode === 'road'
                ? customText.mapPathRoad(formattedDistance)
                : customText.mapPathStraight(formattedDistance)

    return (
        <section
            className="simulator-route-map"
            data-theme={uiMode}
            data-company={operator}
            aria-label={appText.routeMapTitle}
        >
            <div className="custom-route-map__header">
                <div className="custom-route-map__title-group">
                    <h3 className="custom-route-map__title">
                        <MapIcon size={15} aria-hidden="true" />
                        <span>
                            {hasRoute ? `${routeDetail.route} · ${appText.routeMapTitle}` : appText.routeMapTitle}
                        </span>
                    </h3>
                    {hasRoute && (pathState.isLoading || hasPath) && (
                        <Badge size="1" variant="soft" color={badgeColor}>
                            <Navigation size={11} aria-hidden="true" />
                            <span>{badgeLabel}</span>
                        </Badge>
                    )}
                </div>

                <div className="simulator-route-map__actions">
                    <Button
                        type="button"
                        size="1"
                        variant="soft"
                        color="gray"
                        disabled={mappedStops.length === 0}
                        onClick={() => setFocusTrigger(c => c + 1)}
                    >
                        <Crosshair size={12} aria-hidden="true" />
                        {appText.routeMapFocusCurrent}
                    </Button>
                    <Button
                        type="button"
                        size="1"
                        variant="soft"
                        color="gray"
                        disabled={!hasPath && mappedStops.length === 0}
                        onClick={() => setFitTrigger(c => c + 1)}
                    >
                        <Maximize2 size={12} aria-hidden="true" />
                        {customText.mapFitAll}
                    </Button>
                    {onClose && (
                        <IconButton
                            type="button"
                            size="1"
                            variant="ghost"
                            color="gray"
                            aria-label={appText.routeMapClose}
                            title={appText.routeMapClose}
                            onClick={onClose}
                        >
                            <X size={14} aria-hidden="true" />
                        </IconButton>
                    )}
                </div>
            </div>

            <div className="custom-route-map__canvas-wrap">
                <RouteMapCanvas
                    stops={mappedStops}
                    routeGeoJson={pathState.geojson}
                    isDashed={pathState.mode === 'straight' || pathState.mode === 'loading'}
                    operator={operator}
                    uiMode={uiMode}
                    language={language}
                    focusedStopId={String(currentStopIndex)}
                    focusTrigger={focusTrigger}
                    fitTrigger={fitTrigger}
                    onSelectStop={handleSelectStop}
                    text={customText}
                />
                {!hasRoute && (
                    <div className="custom-route-map__overlay-hint">
                        {appText.routeMapEmptyHint}
                    </div>
                )}
            </div>

            {hasRoute && missingCoordCount > 0 && (
                <p className="custom-route-map__notice" role="status">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>
                        {operator === 'ctb' && mappedStops.length === 0
                            ? customText.mapCtbNoCoordsNotice
                            : customText.mapMissingCoordsNotice(missingCoordCount)}
                    </span>
                </p>
            )}
        </section>
    )
})
