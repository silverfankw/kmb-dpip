import 'maplibre-gl/dist/maplibre-gl.css'
import '@styles/routeMap/routeMap.css'
import maplibregl from 'maplibre-gl'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { flattenStopName } from '@utils'
import { calculateGeoJsonBounds } from '@utils/routeMap/routeMapPath'
import {
    ROUTE_ARROW_IMAGE_ID,
    buildFallbackMapStyle,
    createRouteArrowImageData,
    fetchRouteMapStyle,
    getOperatorRouteColors,
} from '@utils/routeMap/routeMapStyle'

const HK_CENTER = [114.1694, 22.3193]
const HK_DEFAULT_ZOOM = 11
const SINGLE_STOP_ZOOM = 16
const FOCUS_STOP_MIN_ZOOM = 15

const ROUTE_SOURCE_ID = 'route-path'
const ROUTE_CASING_LAYER_ID = 'route-path-casing'
const ROUTE_FILL_LAYER_ID = 'route-path-fill'
const ROUTE_ARROWS_LAYER_ID = 'route-path-arrows'

const EMPTY_FEATURE_COLLECTION = {
    type: 'FeatureCollection',
    features: [],
}

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')

const buildPopupHtml = ({ stop, stopNumber, role, language = 'zh', text }) => {
    const roleBadge = role === 'origin'
        ? `<span class="custom-route-map__popup-tag custom-route-map__popup-tag--origin">${escapeHtml(text.originTag)}</span>`
        : role === 'destination'
            ? `<span class="custom-route-map__popup-tag custom-route-map__popup-tag--destination">${escapeHtml(text.destinationTag)}</span>`
            : ''
    const boundHint = language === 'en' ? stop.boundHintEn : stop.boundHintZh
    const directionLabel = text.stopDirectionLabels?.[stop.directionCode]
        ?? (boundHint ? (language === 'en' ? `to ${boundHint}` : `往${boundHint}`) : null)
    const metaLine = [directionLabel, stop.routeHint].filter(Boolean).join(' · ')
    const metaHtml = metaLine
        ? `<div class="custom-route-map__popup-coords">${escapeHtml(metaLine)}</div>`
        : ''
    const coordsHtml = Number.isFinite(stop.lat) && Number.isFinite(stop.long)
        ? `<div class="custom-route-map__popup-coords">${stop.lat.toFixed(5)}, ${stop.long.toFixed(5)}</div>`
        : ''

    return `
        <div class="custom-route-map__popup">
            <div class="custom-route-map__popup-header">
                <span>${escapeHtml(text.stopRowLabel(stopNumber - 1))}</span>
                ${roleBadge}
            </div>
            <div class="custom-route-map__popup-zh">${escapeHtml(flattenStopName(stop.zh, 'zh'))}</div>
            <div class="custom-route-map__popup-en">${escapeHtml(flattenStopName(stop.en, 'en'))}</div>
            ${metaHtml}
            ${coordsHtml}
        </div>
    `
}

const getPinClassName = ({ role, state, isFocused }) => [
    'custom-route-map__pin',
    role === 'origin' ? 'custom-route-map__pin--origin' : '',
    role === 'destination' ? 'custom-route-map__pin--destination' : '',
    state === 'active' ? 'custom-route-map__pin--active' : '',
    state === 'passed' ? 'custom-route-map__pin--passed' : '',
    isFocused ? 'custom-route-map__pin--focused' : '',
].filter(Boolean).join(' ')

const buildMarkerElement = ({ stopNumber, role, state, isFocused, operator, title }) => {
    const wrapper = document.createElement('button')
    wrapper.type = 'button'
    wrapper.className = 'custom-route-map__pin-wrapper'
    wrapper.title = title
    wrapper.setAttribute('aria-label', title)

    const pin = document.createElement('div')
    pin.className = getPinClassName({ role, state, isFocused })
    pin.dataset.operator = operator

    const number = document.createElement('span')
    number.className = 'custom-route-map__pin-number'
    number.textContent = String(stopNumber)

    pin.appendChild(number)
    wrapper.appendChild(pin)
    return { wrapper, pin }
}

const removeMarkers = (markers) => {
    for (const marker of markers) {
        marker.getPopup()?.remove()
        marker.remove()
    }
}

const ensureRouteLayers = (map, geojson, { isDashed, operator, uiMode }, { force = false } = {}) => {
    if (!map || (!force && !map.isStyleLoaded())) return

    if (!map.hasImage(ROUTE_ARROW_IMAGE_ID)) {
        const arrow = createRouteArrowImageData()
        if (arrow) {
            map.addImage(ROUTE_ARROW_IMAGE_ID, arrow, { pixelRatio: 2 })
        }
    }

    const data = geojson?.features?.length ? geojson : EMPTY_FEATURE_COLLECTION
    const { fill, casing } = getOperatorRouteColors(operator, uiMode)
    const dashArray = isDashed ? [2, 2] : [1, 0]

    const existingSource = map.getSource(ROUTE_SOURCE_ID)
    if (existingSource) {
        existingSource.setData(data)
    } else {
        map.addSource(ROUTE_SOURCE_ID, {
            type: 'geojson',
            data,
        })
    }

    if (!map.getLayer(ROUTE_CASING_LAYER_ID)) {
        map.addLayer({
            id: ROUTE_CASING_LAYER_ID,
            type: 'line',
            source: ROUTE_SOURCE_ID,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
                'line-color': casing,
                'line-width': 8,
                'line-opacity': 0.78,
                'line-dasharray': dashArray,
            },
        })
    } else {
        map.setPaintProperty(ROUTE_CASING_LAYER_ID, 'line-color', casing)
        map.setPaintProperty(ROUTE_CASING_LAYER_ID, 'line-dasharray', dashArray)
    }

    if (!map.getLayer(ROUTE_FILL_LAYER_ID)) {
        map.addLayer({
            id: ROUTE_FILL_LAYER_ID,
            type: 'line',
            source: ROUTE_SOURCE_ID,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
                'line-color': fill,
                'line-width': 4.5,
                'line-opacity': 0.96,
                'line-dasharray': dashArray,
            },
        })
    } else {
        map.setPaintProperty(ROUTE_FILL_LAYER_ID, 'line-color', fill)
        map.setPaintProperty(ROUTE_FILL_LAYER_ID, 'line-dasharray', dashArray)
    }

    if (!map.getLayer(ROUTE_ARROWS_LAYER_ID)) {
        map.addLayer({
            id: ROUTE_ARROWS_LAYER_ID,
            type: 'symbol',
            source: ROUTE_SOURCE_ID,
            layout: {
                'symbol-placement': 'line',
                'symbol-spacing': 70,
                'icon-image': ROUTE_ARROW_IMAGE_ID,
                'icon-rotation-alignment': 'map',
                'icon-allow-overlap': true,
                'icon-ignore-placement': true,
            },
        })
    }
}

export const RouteMapCanvas = memo(function RouteMapCanvas({
    stops = [],
    routeGeoJson = null,
    isDashed = false,
    operator = 'kmb',
    uiMode = 'night',
    language = 'zh',
    focusedStopId = null,
    focusTrigger = 0,
    fitTrigger = 0,
    onSelectStop,
    text,
    className = 'custom-route-map__canvas',
}) {
    const containerRef = useRef(null)
    const mapRef = useRef(null)
    const markersRef = useRef([])
    const markersByIdRef = useRef(new Map())
    const markerRecordsByIdRef = useRef(new Map())
    const lastBoundsSignatureRef = useRef('')
    const styleReadyRef = useRef(false)
    const latestRouteStateRef = useRef({ routeGeoJson, isDashed, operator, uiMode })
    const latestOnSelectStopRef = useRef(onSelectStop)
    const latestStopsByIdRef = useRef(new Map())
    const latestTextRef = useRef(text)

    latestRouteStateRef.current = { routeGeoJson, isDashed, operator, uiMode }
    latestOnSelectStopRef.current = onSelectStop
    latestTextRef.current = text

    const stopsById = useMemo(() => {
        const map = new Map()
        for (const entry of stops) {
            map.set(entry.rowId, entry)
        }
        return map
    }, [stops])
    latestStopsByIdRef.current = stopsById

    const markerStructureSignature = useMemo(
        () => `${operator}|${language}|` + stops
            .map(item => `${item.rowId}:${item.stopNumber}:${item.stop?.id ?? ''}:${item.stop?.zh ?? ''}:${item.stop?.en ?? ''}:${item.coords.lat.toFixed(6)},${item.coords.lng.toFixed(6)}`)
            .join('|'),
        [operator, language, stops]
    )

    const boundsSignature = useMemo(() => {
        const stopSig = stops
            .map(item => `${item.rowId}:${item.coords.lat.toFixed(5)},${item.coords.lng.toFixed(5)}`)
            .join('|')
        const geomSig = routeGeoJson?.features?.length
            ? `${routeGeoJson.features.length}:${JSON.stringify(routeGeoJson.features[0]?.geometry?.coordinates?.[0] ?? '')}`
            : '0'
        return `${stopSig}#${geomSig}`
    }, [stops, routeGeoJson])

    const fitToRoute = useCallback((animate = true) => {
        const map = mapRef.current
        if (!map) return

        const bounds = calculateGeoJsonBounds(
            routeGeoJson,
            stops.map(item => item.coords)
        )

        if (!bounds) {
            map.jumpTo({ center: HK_CENTER, zoom: HK_DEFAULT_ZOOM })
            return
        }

        const [sw, ne] = bounds
        if (Math.abs(sw[0] - ne[0]) < 1e-6 && Math.abs(sw[1] - ne[1]) < 1e-6) {
            if (animate) {
                map.flyTo({ center: sw, zoom: SINGLE_STOP_ZOOM, duration: 450 })
            } else {
                map.jumpTo({ center: sw, zoom: SINGLE_STOP_ZOOM })
            }
            if (stops.length === 1) {
                markersByIdRef.current.get(stops[0].rowId)?.togglePopup()
            }
            return
        }

        map.fitBounds(bounds, {
            padding: 44,
            maxZoom: SINGLE_STOP_ZOOM,
            duration: animate ? 500 : 0,
        })
    }, [routeGeoJson, stops])

    // Initialize MapLibre instance once on mount
    useEffect(() => {
        const container = containerRef.current
        if (!container) return undefined
        const markersById = markersByIdRef.current

        const map = new maplibregl.Map({
            container,
            style: buildFallbackMapStyle({ uiMode, language }),
            center: HK_CENTER,
            zoom: HK_DEFAULT_ZOOM,
            maxZoom: 20,
            attributionControl: { compact: true },
        })

        map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right')

        const handleStyleImageMissing = (event) => {
            if (event.id !== ROUTE_ARROW_IMAGE_ID || map.hasImage(ROUTE_ARROW_IMAGE_ID)) return
            const arrow = createRouteArrowImageData()
            if (arrow) {
                map.addImage(ROUTE_ARROW_IMAGE_ID, arrow, { pixelRatio: 2 })
            }
        }

        const handleStyleLoad = () => {
            styleReadyRef.current = true
            const current = latestRouteStateRef.current
            ensureRouteLayers(map, current.routeGeoJson, current, { force: true })
        }

        map.on('styleimagemissing', handleStyleImageMissing)
        map.on('style.load', handleStyleLoad)
        mapRef.current = map

        let resizeObserver = null
        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => {
                map.resize()
            })
            resizeObserver.observe(container)
        }

        const markerRecordsById = markerRecordsByIdRef.current

        return () => {
            resizeObserver?.disconnect()
            removeMarkers(markersRef.current)
            markersRef.current = []
            markersById.clear()
            markerRecordsById.clear()
            map.off('styleimagemissing', handleStyleImageMissing)
            map.off('style.load', handleStyleLoad)
            map.remove()
            mapRef.current = null
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Load and apply OpenFreeMap + HK LandsD style when theme or language changes
    useEffect(() => {
        const map = mapRef.current
        if (!map) return undefined

        const controller = new AbortController()
        fetchRouteMapStyle({
            uiMode,
            language,
            includeHkLabels: true,
            signal: controller.signal,
        })
            .then(style => {
                if (!controller.signal.aborted && mapRef.current === map) {
                    styleReadyRef.current = false
                    map.setStyle(style)
                }
            })
            .catch(error => {
                if (!controller.signal.aborted && error?.name !== 'AbortError') {
                    console.warn('Unable to load map style:', error)
                }
            })

        return () => controller.abort()
    }, [uiMode, language])

    // Sync GeoJSON route source & 3-layer styling whenever path or theme/operator changes
    useEffect(() => {
        const map = mapRef.current
        if (!map || (!styleReadyRef.current && !map.isStyleLoaded())) return
        ensureRouteLayers(map, routeGeoJson, { isDashed, operator, uiMode }, { force: styleReadyRef.current })
    }, [routeGeoJson, isDashed, operator, uiMode])

    // Create MapLibre markers & popups only when the stop list, coordinates, operator, or language changes
    useEffect(() => {
        const map = mapRef.current
        if (!map) return

        removeMarkers(markersRef.current)
        markersRef.current = []
        markersByIdRef.current.clear()
        markerRecordsByIdRef.current.clear()

        const coordCounts = new Map()
        const currentStops = Array.from(latestStopsByIdRef.current.values())
        const currentText = latestTextRef.current

        currentStops.forEach((entry, index) => {
            const role = index === 0
                ? 'origin'
                : currentStops.length >= 2 && index === currentStops.length - 1
                    ? 'destination'
                    : 'intermediate'

            const coordKey = `${entry.coords.lat.toFixed(6)},${entry.coords.lng.toFixed(6)}`
            const duplicateCount = coordCounts.get(coordKey) ?? 0
            coordCounts.set(coordKey, duplicateCount + 1)

            const angle = duplicateCount * ((2 * Math.PI) / 6)
            const offsetRadius = duplicateCount === 0 ? 0 : 0.00012
            const displayLat = entry.coords.lat + Math.sin(angle) * offsetRadius
            const displayLng = entry.coords.lng + Math.cos(angle) * offsetRadius

            const stopTitle = language === 'en'
                ? flattenStopName(entry.stop.en, 'en')
                : flattenStopName(entry.stop.zh, 'zh')
            const { wrapper, pin } = buildMarkerElement({
                stopNumber: entry.stopNumber,
                role,
                state: entry.state,
                isFocused: false,
                operator,
                title: `${entry.stopNumber}. ${stopTitle}`,
            })

            const rowId = entry.rowId
            wrapper.addEventListener('click', () => {
                const latestEntry = latestStopsByIdRef.current.get(rowId) ?? entry
                latestOnSelectStopRef.current?.(rowId, latestEntry)
            })

            const popup = new maplibregl.Popup({
                offset: 30,
                closeButton: true,
                maxWidth: '260px',
            }).setHTML(buildPopupHtml({
                stop: entry.stop,
                stopNumber: entry.stopNumber,
                role,
                language,
                text: currentText,
            }))

            const marker = new maplibregl.Marker({
                element: wrapper,
                anchor: 'bottom',
            })
                .setLngLat([displayLng, displayLat])
                .setPopup(popup)
                .addTo(map)

            markersRef.current.push(marker)
            markersByIdRef.current.set(rowId, marker)
            markerRecordsByIdRef.current.set(rowId, { wrapper, pin, role })
        })
    }, [markerStructureSignature, operator, language])

    // Update marker active/passed/focused styling in place without recreating MapLibre markers
    useEffect(() => {
        for (const entry of stops) {
            const record = markerRecordsByIdRef.current.get(entry.rowId)
            if (!record) continue
            const isFocused = entry.rowId === focusedStopId
            const nextClassName = getPinClassName({
                role: record.role,
                state: entry.state,
                isFocused,
            })
            if (record.pin.className !== nextClassName) {
                record.pin.className = nextClassName
            }
            const nextZIndex = (isFocused || entry.state === 'active') ? '5' : ''
            if (record.wrapper.style.zIndex !== nextZIndex) {
                record.wrapper.style.zIndex = nextZIndex
            }
        }
    }, [stops, focusedStopId, markerStructureSignature])

    // Auto-fit bounds when route geometry or stop set changes
    useEffect(() => {
        if (lastBoundsSignatureRef.current === boundsSignature) return
        lastBoundsSignatureRef.current = boundsSignature
        fitToRoute(true)
    }, [boundsSignature, fitToRoute])

    // Fit all when requested explicitly by parent button
    useEffect(() => {
        if (fitTrigger === 0) return
        fitToRoute(true)
    }, [fitTrigger, fitToRoute])

    // Fly to focused stop when requested by stop list or simulator navigation
    useEffect(() => {
        if (!focusedStopId || focusTrigger === 0) return
        const map = mapRef.current
        const marker = markersByIdRef.current.get(focusedStopId)
        if (!map || !marker) return

        const lngLat = marker.getLngLat()
        map.flyTo({
            center: [lngLat.lng, lngLat.lat],
            zoom: Math.max(map.getZoom(), FOCUS_STOP_MIN_ZOOM),
            duration: 450,
        })
    }, [focusedStopId, focusTrigger])

    return <div ref={containerRef} className={className} />
})
