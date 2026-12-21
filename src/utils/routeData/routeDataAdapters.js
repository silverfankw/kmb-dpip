import { buildRouteKey, normalizeValue, routeStoreConfig } from '../../store/storeConfig.js'
import { calculateHaversineMeters } from '../routeMap/routeMapPath.js'
import { normalizeRouteTypes } from './routeTypes.js'
import { flattenStopName, hasStopNameSeparators } from './stopNameFormatters.js'

const operatorFields = {
    kmb: { originZh: 'orig_tc', destinationZh: 'dest_tc', hasServiceType: true },
    ctb: { originZh: 'orig_zh', destinationZh: 'dest_zh', hasServiceType: false },
}

const lwbWelcomeRoutes = new Set(['R8', 'R33', 'R42', 'X1', 'X33', 'X36', 'X40', 'X43', 'X47', 'S1'])
const welcomeStopIds = ['NOTESTARTKMB01', 'NOTESTARTKMBHK2', 'NOTESTARTLWB01']
const zhStopCollator = new Intl.Collator('zh-Hant')
const enStopCollator = new Intl.Collator('en')
const routeNumberCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const STOP_CLUSTER_DISTANCE_METERS = 60
const MAX_ROUTE_HINT_COUNT = 4

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const hasValidCoord = value => typeof value === 'number' && Number.isFinite(value)
const isHongKongCoordinate = (lat, long) =>
    hasValidCoord(lat) &&
    hasValidCoord(long) &&
    lat >= 22.14 &&
    lat <= 22.58 &&
    long >= 113.82 &&
    long <= 114.45

const FALLBACK_WELCOME_STOPS = {
    NOTESTARTKMB01: {
        id: 'NOTESTARTKMB01',
        zh: '歡迎乘坐九龍巴士',
        en: 'WELCOME ABOARD',
    },
    NOTESTARTLWB01: {
        id: 'NOTESTARTLWB01',
        zh: '歡迎乘坐龍運巴士',
        en: 'WELCOME ONBOARD|LONG WIN BUS',
    },
    NOTESTARTKMBHK2: {
        id: 'NOTESTARTKMBHK2',
        zh: '九巴遊香港>HK2天際漫遊',
        en: 'WELCOME ABOARD|KMB TOUR HK>HK2 "SKYWALK"',
    },
}

export const getWelcomeStopId = route => {
    if (route === 'HK2') return 'NOTESTARTKMBHK2'
    return /^(A|E|NA|S64)/.test(route) || lwbWelcomeRoutes.has(route)
        ? 'NOTESTARTLWB01' : 'NOTESTARTKMB01'
}

export const resolveWelcomeStop = (routeNumber = '', welcomeStops = {}) => {
    const welcomeId = getWelcomeStopId(routeNumber)
    return (
        welcomeStops?.[welcomeId] ??
        FALLBACK_WELCOME_STOPS[welcomeId] ??
        welcomeStops?.NOTESTARTKMB01 ??
        FALLBACK_WELCOME_STOPS.NOTESTARTKMB01
    )
}

export const getStopDirectionCode = (stopId) => {
    if (typeof stopId !== 'string' || !stopId) return null
    if (stopId.startsWith('STOPHK2')) return 'HK2'
    const match = stopId.match(/^[A-Z][A-Z0-9]{3}([NESWTKA])\d/)
    return match ? match[1] : null
}

export const extractOperatorStops = (data, operator = routeStoreConfig.defaultOperator) => {
    if (!Object.hasOwn(operatorFields, operator)) {
        throw new Error(`Unsupported route operator: ${operator}`)
    }
    if (!isRecord(data) || !isRecord(data.stops) || !isRecord(data.stops[operator])) {
        return { stops: [], welcomeStops: {} }
    }

    const stopLookup = data.stops[operator]
    const normalizeStop = createStopNormalizer(stopLookup, operator)
    const welcomeStops = Object.create(null)
    if (operator === 'kmb') {
        welcomeStopIds.forEach(stopId => {
            if (Object.hasOwn(stopLookup, stopId)) {
                welcomeStops[stopId] = normalizeStop(stopId, 'welcome messages')
            }
        })
    }

    const fields = operatorFields[operator]
    const stopIdToRoutes = new Map()
    const stopIdToDestinations = new Map()
    const operatorRoutes = Array.isArray(data.routes?.[operator]) ? data.routes[operator] : []
    operatorRoutes.forEach(route => {
        if (!isRecord(route) || typeof route.route !== 'string' || !Array.isArray(route.stops)) return
        const routeCode = route.route.trim()
        if (!routeCode) return
        const destZh = typeof route[fields.destinationZh] === 'string' ? route[fields.destinationZh].trim() : ''
        const destEn = typeof route.dest_en === 'string' ? route.dest_en.trim() : ''
        route.stops.forEach(stopId => {
            if (typeof stopId !== 'string') return
            let set = stopIdToRoutes.get(stopId)
            if (!set) {
                set = new Set()
                stopIdToRoutes.set(stopId, set)
            }
            set.add(routeCode)
            if (destZh || destEn) {
                let destMap = stopIdToDestinations.get(stopId)
                if (!destMap) {
                    destMap = new Map()
                    stopIdToDestinations.set(stopId, destMap)
                }
                const destKey = destZh || destEn
                if (!destMap.has(destKey)) {
                    destMap.set(destKey, { zh: destZh || destEn, en: destEn || destZh })
                }
            }
        })
    })

    const clustersByName = new Map()
    Object.keys(stopLookup).forEach(stopId => {
        if (stopId.startsWith('NOTE')) return
        const rawStop = stopLookup[stopId]
        if (!isRecord(rawStop)) return
        const zh = rawStop.stop_name_zh ?? rawStop.name_tc
        const en = rawStop.stop_name_en ?? rawStop.name_en
        if (typeof zh !== 'string' || !zh.trim() || typeof en !== 'string' || !en.trim()) return

        const normalizedStop = normalizeStop(stopId, `stops.${operator}`)
        const dedupeKey = `${normalizedStop.zh.trim()}|${normalizedStop.en.trim().toUpperCase()}`
        let clusters = clustersByName.get(dedupeKey)
        if (!clusters) {
            clusters = []
            clustersByName.set(dedupeKey, clusters)
        }

        const directionCode = getStopDirectionCode(stopId)
        const hasCoords = isHongKongCoordinate(normalizedStop.lat, normalizedStop.long)
        const routesForStop = stopIdToRoutes.get(stopId)
        const destinationsForStop = stopIdToDestinations.get(stopId)
        let targetCluster = null

        if (hasCoords) {
            const point = { lat: normalizedStop.lat, lng: normalizedStop.long }
            targetCluster = clusters.find(cluster =>
                cluster.hasCoords &&
                cluster.directionCode === directionCode &&
                calculateHaversineMeters(cluster.point, point) <= STOP_CLUSTER_DISTANCE_METERS
            ) ?? null

            if (!targetCluster) {
                const unmappedCluster = clusters.find(cluster =>
                    !cluster.hasCoords && cluster.directionCode === directionCode
                )
                if (unmappedCluster) {
                    unmappedCluster.stop = normalizedStop
                    unmappedCluster.hasCoords = true
                    unmappedCluster.point = point
                    targetCluster = unmappedCluster
                }
            }
        } else if (operator !== 'ctb' || !routesForStop?.size) {
            targetCluster = clusters.find(cluster => cluster.directionCode === directionCode) ?? null
        }

        if (!targetCluster) {
            targetCluster = {
                stop: normalizedStop,
                directionCode,
                hasCoords,
                point: hasCoords ? { lat: normalizedStop.lat, lng: normalizedStop.long } : null,
                routes: new Set(),
                destinations: new Map(),
            }
            clusters.push(targetCluster)
        }

        if (routesForStop) {
            routesForStop.forEach(routeCode => targetCluster.routes.add(routeCode))
        }
        if (destinationsForStop) {
            destinationsForStop.forEach((dest, destKey) => {
                if (!targetCluster.destinations.has(destKey)) {
                    targetCluster.destinations.set(destKey, dest)
                }
            })
        }
    })

    const stops = []
    clustersByName.forEach(clusters => {
        const hasMultipleClusters = clusters.length > 1
        const destClusterCounts = hasMultipleClusters ? new Map() : null
        if (destClusterCounts) {
            clusters.forEach(cluster => {
                cluster.destinations.forEach((_, destKey) => {
                    destClusterCounts.set(destKey, (destClusterCounts.get(destKey) ?? 0) + 1)
                })
            })
        }

        clusters.forEach(cluster => {
            const directionCode = cluster.directionCode
            const shouldAttachDirection = Boolean(directionCode && (hasMultipleClusters || directionCode === 'HK2'))
            const shouldAttachRoutes = hasMultipleClusters && cluster.routes.size > 0
            const shouldAttachBoundHint = hasMultipleClusters && !shouldAttachDirection && cluster.destinations.size > 0

            if (!shouldAttachDirection && !shouldAttachRoutes && !shouldAttachBoundHint) {
                stops.push(cluster.stop)
                return
            }

            let routeHint
            if (shouldAttachRoutes) {
                const sortedRoutes = [...cluster.routes].sort(routeNumberCollator.compare)
                routeHint = sortedRoutes.length > MAX_ROUTE_HINT_COUNT
                    ? `${sortedRoutes.slice(0, MAX_ROUTE_HINT_COUNT).join(', ')}…`
                    : sortedRoutes.join(', ')
            }

            let boundHintZh
            let boundHintEn
            if (shouldAttachBoundHint) {
                let chosen = null
                for (const [destKey, dest] of cluster.destinations) {
                    if ((destClusterCounts.get(destKey) ?? 0) < clusters.length) {
                        chosen = dest
                        break
                    }
                }
                if (!chosen) {
                    chosen = cluster.destinations.values().next().value
                }
                if (chosen) {
                    boundHintZh = chosen.zh
                    boundHintEn = chosen.en
                }
            }

            stops.push({
                ...cluster.stop,
                ...(shouldAttachDirection && { directionCode }),
                ...(boundHintZh && { boundHintZh }),
                ...(boundHintEn && { boundHintEn }),
                ...(routeHint && { routeHint }),
            })
        })
    })

    stops.sort((a, b) =>
        zhStopCollator.compare(a.zh, b.zh) ||
        enStopCollator.compare(a.en, b.en) ||
        enStopCollator.compare(a.directionCode ?? '', b.directionCode ?? '') ||
        zhStopCollator.compare(a.boundHintZh ?? '', b.boundHintZh ?? '') ||
        routeNumberCollator.compare(a.routeHint ?? '', b.routeHint ?? '')
    )
    return { stops, welcomeStops }
}

const requireText = (value, field) => {
    if (
        (typeof value !== 'string' && typeof value !== 'number') ||
        (typeof value === 'number' && !Number.isFinite(value)) ||
        !String(value).trim()
    ) {
        throw new Error(`Invalid route data: ${field} must contain text.`)
    }

    return normalizeValue(value)
}

const normalizeRouteFields = (source, context, operator) => {
    const fields = operatorFields[operator]

    return {
        operator,
        route: requireText(source.route, `${context}.route`),
        bound: requireText(source.bound, `${context}.bound`),
        service_type: fields.hasServiceType
            ? requireText(source.service_type, `${context}.service_type`) : '',
        orig_tc: flattenStopName(requireText(source[fields.originZh], `${context}.${fields.originZh}`), 'zh'),
        orig_en: flattenStopName(requireText(
            source.orig_en === undefined && operator === 'kmb' ? source.ORIG_EN : source.orig_en,
            `${context}.orig_en`
        ), 'en'),
        dest_tc: flattenStopName(requireText(source[fields.destinationZh], `${context}.${fields.destinationZh}`), 'zh'),
        dest_en: flattenStopName(requireText(source.dest_en, `${context}.dest_en`), 'en'),
        specialRemark: normalizeValue(source.special_remark_tc ?? source.special_remark_en ?? source.specialRemark ?? ''),
        route_cancelled: source.route_cancelled === true,
        type: normalizeRouteTypes(source.type, operator),
    }
}

const createStopNormalizer = (stopLookup, operator) => {
    const normalizedStops = new Map()

    return (stopId, context) => {
        if (typeof stopId !== 'string' || !stopId.trim()) {
            throw new Error(`Invalid route data: ${context} stop IDs must be non-empty strings.`)
        }
        if (normalizedStops.has(stopId)) return normalizedStops.get(stopId)

        const stop = Object.hasOwn(stopLookup, stopId) ? stopLookup[stopId] : null
        if (!isRecord(stop)) {
            throw new Error(`Invalid route data: ${context} references missing stop ${operator}/${stopId}.`)
        }

        const hasCoords = isHongKongCoordinate(stop.lat, stop.long)
        const rawZh = requireText(stop.stop_name_zh ?? stop.name_tc, `stops.${operator}.${stopId}.stop_name_zh`)
        const rawEnSource = requireText(stop.stop_name_en ?? stop.name_en, `stops.${operator}.${stopId}.stop_name_en`)
        const legacyWrapEn = stop.stop_name_wrap_en != null && stop.stop_name_wrap_en !== ''
            ? requireText(stop.stop_name_wrap_en, `stops.${operator}.${stopId}.stop_name_wrap_en`)
            : ''
        const rawEn = hasStopNameSeparators(rawEnSource) ? rawEnSource : (legacyWrapEn || rawEnSource)
        const zh = flattenStopName(rawZh, 'zh')
        const en = flattenStopName(rawEn, 'en')
        const normalizedStop = {
            id: stopId,
            zh,
            en,
            ...(hasCoords && { lat: stop.lat, long: stop.long }),
            ...(hasStopNameSeparators(rawZh) && { rawZh }),
            ...(hasStopNameSeparators(rawEn) && { rawEn }),
        }
        normalizedStops.set(stopId, normalizedStop)
        return normalizedStop
    }
}

export const normalizeRouteData = (data, operator = routeStoreConfig.defaultOperator) => {
    if (!Object.hasOwn(operatorFields, operator)) {
        throw new Error(`Unsupported route operator: ${operator}`)
    }

    if (!isRecord(data) || !isRecord(data.routes) || !isRecord(data.stops)) {
        throw new Error('Invalid route data: expected operator-grouped routes and stops.')
    }

    const sourceRoutes = data.routes[operator]
    const stopLookup = data.stops[operator]

    if (!Array.isArray(sourceRoutes) || sourceRoutes.length === 0 || !isRecord(stopLookup)) {
        throw new Error(`Invalid route data: routes.${operator} must be a non-empty array and stops.${operator} must be an object.`)
    }

    const fields = operatorFields[operator]
    const seenKeys = new Set()
    const normalizeStop = createStopNormalizer(stopLookup, operator)
    const normalizedRoutes = []
    if (operator === 'kmb') {
        welcomeStopIds.forEach(stopId => normalizeStop(stopId, 'welcome messages'))
    }

    sourceRoutes.forEach((source, index) => {
        const context = `routes.${operator}[${index}]`
        if (!isRecord(source)) {
            throw new Error(`Invalid route data: ${context} must be an object.`)
        }

        const route = normalizeRouteFields(source, context, operator)

        const stopIds = source.stops
        if (!routeStoreConfig.boundValues.includes(route.bound) || !Array.isArray(stopIds)) {
            throw new Error(`Invalid route data: ${context} must have an I/O bound and a stops array.`)
        }
        if (fields.hasServiceType && stopIds.length === 0) {
            throw new Error(`Invalid route data: ${context} has no stops.`)
        }

        route.stops = stopIds.map(stopId => normalizeStop(stopId, context))
        if (operator === 'kmb') {
            route.firstStopWelcome = normalizeStop(getWelcomeStopId(route.route), context)
        }

        const key = buildRouteKey(route)
        if (!seenKeys.has(key)) {
            seenKeys.add(key)
            normalizedRoutes.push(route)
        }
    })

    return normalizedRoutes
}
