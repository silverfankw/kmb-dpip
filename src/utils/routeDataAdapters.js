import { buildRouteKey, normalizeValue, routeStoreConfig } from '../store/storeConfig.js'

const operatorFields = {
    kmb: { originZh: 'orig_tc', destinationZh: 'dest_tc', hasServiceType: true },
    ctb: { originZh: 'orig_zh', destinationZh: 'dest_zh', hasServiceType: false },
}

const lwbWelcomeRoutes = new Set(['R8', 'R33', 'R42', 'X1', 'X33', 'X36', 'X40', 'X43', 'X47', 'S1'])
const welcomeStopIds = ['NOTESTARTKMB01', 'NOTESTARTKMBHK2', 'NOTESTARTLWB01']

export const getWelcomeStopId = route => {
    if (route === 'HK2') return 'NOTESTARTKMBHK2'
    return /^(A|E|NA|S64)/.test(route) || lwbWelcomeRoutes.has(route)
        ? 'NOTESTARTLWB01' : 'NOTESTARTKMB01'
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

    const seenNames = new Set()
    const stops = []
    Object.keys(stopLookup).forEach(stopId => {
        if (stopId.startsWith('NOTE')) return
        const rawStop = stopLookup[stopId]
        if (!isRecord(rawStop)) return
        const zh = rawStop.stop_name_zh ?? rawStop.name_tc
        const en = rawStop.stop_name_en ?? rawStop.name_en
        if (typeof zh !== 'string' || !zh.trim() || typeof en !== 'string' || !en.trim()) return

        const normalizedStop = normalizeStop(stopId, `stops.${operator}`)
        const dedupeKey = `${normalizedStop.zh.trim()}|${normalizedStop.en.trim().toUpperCase()}`
        if (seenNames.has(dedupeKey)) return
        seenNames.add(dedupeKey)
        stops.push(normalizedStop)
    })

    stops.sort((a, b) => a.zh.localeCompare(b.zh, 'zh-Hant') || a.en.localeCompare(b.en))
    return { stops, welcomeStops }
}

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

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
        orig_tc: requireText(source[fields.originZh], `${context}.${fields.originZh}`),
        orig_en: requireText(
            source.orig_en === undefined && operator === 'kmb' ? source.ORIG_EN : source.orig_en,
            `${context}.orig_en`
        ),
        dest_tc: requireText(source[fields.destinationZh], `${context}.${fields.destinationZh}`),
        dest_en: requireText(source.dest_en, `${context}.dest_en`),
        specialRemark: normalizeValue(source.special_remark_tc ?? source.special_remark_en ?? source.specialRemark ?? ''),
        route_cancelled: source.route_cancelled === true,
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

        const normalizedStop = {
            id: stopId,
            zh: requireText(stop.stop_name_zh ?? stop.name_tc, `stops.${operator}.${stopId}.stop_name_zh`),
            en: requireText(stop.stop_name_en ?? stop.name_en, `stops.${operator}.${stopId}.stop_name_en`),
            ...(stop.stop_name_wrap_en != null && stop.stop_name_wrap_en !== '' && {
                stop_name_wrap_en: requireText(stop.stop_name_wrap_en, `stops.${operator}.${stopId}.stop_name_wrap_en`),
            }),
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
