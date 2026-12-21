import { resolveWelcomeStop } from '../routeData/routeDataAdapters.js'
import { flattenStopName } from '../routeData/stopNameFormatters.js'
import { routeStoreConfig } from '../../store/storeConfig.js'

export const CUSTOM_ROUTE_NUMBER_PATTERN = /^(?:NA|NB|[A-Z])?[1-9]\d{0,2}[A-Z]?$/
export const MAX_CUSTOM_ROUTE_LENGTH = 4
export const MIN_CUSTOM_ROUTE_STOPS = 2
const CUSTOM_ROUTES_STORAGE_KEY = 'customRoutes'

export const normalizeCustomRouteNumber = (value = '') =>
    String(value ?? '').replace(/\s+/g, '').toUpperCase()

export const validateCustomRouteNumber = (value = '') => {
    const normalized = normalizeCustomRouteNumber(value)
    if (!normalized) {
        return { valid: false, normalized, errorCode: 'empty' }
    }
    if (normalized.length > MAX_CUSTOM_ROUTE_LENGTH || !CUSTOM_ROUTE_NUMBER_PATTERN.test(normalized)) {
        return { valid: false, normalized, errorCode: 'invalid_format' }
    }
    return { valid: true, normalized, errorCode: null }
}

const stopSearchEntriesCache = new WeakMap()

const getStopSearchEntries = (stops) => {
    let entries = stopSearchEntriesCache.get(stops)
    if (!entries) {
        entries = stops.map(stop => ({
            stop,
            zhLower: flattenStopName(stop.zh, 'zh').toLowerCase(),
            enLower: flattenStopName(stop.en, 'en').toLowerCase(),
        }))
        stopSearchEntriesCache.set(stops, entries)
    }
    return entries
}

export const filterStops = (stops = [], query = '') => {
    const trimmed = String(query ?? '').trim()
    if (!trimmed) return stops

    const lowerQuery = trimmed.toLowerCase()
    const entries = getStopSearchEntries(stops)
    const exactOrPrefix = []
    const substring = []

    for (let index = 0; index < entries.length; index += 1) {
        const { stop, zhLower, enLower } = entries[index]

        if (zhLower.startsWith(lowerQuery) || enLower.startsWith(lowerQuery)) {
            exactOrPrefix.push(stop)
        } else if (zhLower.includes(lowerQuery) || enLower.includes(lowerQuery)) {
            substring.push(stop)
        }
    }

    return [...exactOrPrefix, ...substring]
}

export const resolveCustomRouteWelcomeStop = (routeNumber, welcomeStops = {}) =>
    resolveWelcomeStop(routeNumber, welcomeStops)

export const createCustomRoute = ({
    operator = routeStoreConfig.defaultOperator,
    routeNumber,
    stops = [],
    welcomeStops = {},
    customId,
}) => {
    const { valid, normalized } = validateCustomRouteNumber(routeNumber)
    if (!valid) {
        throw new Error('Invalid custom route number.')
    }
    const validStops = stops.filter(stop => stop && stop.id && stop.zh && stop.en)
    if (validStops.length < MIN_CUSTOM_ROUTE_STOPS) {
        throw new Error(`At least ${MIN_CUSTOM_ROUTE_STOPS} stops are required.`)
    }

    const firstStop = validStops[0]
    const lastStop = validStops[validStops.length - 1]
    const resolvedId = customId || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

    return {
        operator,
        route: normalized,
        bound: 'O',
        service_type: operator === 'kmb' ? '1' : '',
        orig_tc: flattenStopName(firstStop.zh, 'zh'),
        orig_en: flattenStopName(firstStop.en, 'en'),
        dest_tc: flattenStopName(lastStop.zh, 'zh'),
        dest_en: flattenStopName(lastStop.en, 'en'),
        specialRemark: '',
        route_cancelled: false,
        isCustom: true,
        customId: resolvedId,
        stops: validStops,
        ...(operator === 'kmb' && {
            firstStopWelcome: resolveCustomRouteWelcomeStop(normalized, welcomeStops),
        }),
    }
}

const operatorStopCoordsIndexCache = new WeakMap()

const hasValidCoords = candidate =>
    candidate &&
    typeof candidate.lat === 'number' && Number.isFinite(candidate.lat) &&
    typeof candidate.long === 'number' && Number.isFinite(candidate.long)

const getOperatorStopCoordsIndex = (operatorStops) => {
    let index = operatorStopCoordsIndexCache.get(operatorStops)
    if (!index) {
        const byId = new Map()
        for (const candidate of operatorStops) {
            if (hasValidCoords(candidate) && !byId.has(candidate.id)) {
                byId.set(candidate.id, candidate)
            }
        }
        index = { byId }
        operatorStopCoordsIndexCache.set(operatorStops, index)
    }
    return index
}

export const hydrateStopCoordinates = (stop, operatorStops = []) => {
    if (!stop) return stop
    if (hasValidCoords(stop)) {
        return stop
    }
    if (!Array.isArray(operatorStops) || operatorStops.length === 0) return stop

    const { byId: byIdMap } = getOperatorStopCoordsIndex(operatorStops)
    const byId = byIdMap.get(stop.id)
    if (byId) {
        return { ...stop, lat: byId.lat, long: byId.long }
    }

    const zhKey = typeof stop.zh === 'string' ? stop.zh.trim() : ''
    const enKey = typeof stop.en === 'string' ? stop.en.trim().toUpperCase() : ''
    const byNameAndDirection = stop.directionCode
        ? operatorStops.find(candidate =>
            hasValidCoords(candidate) &&
            candidate.directionCode === stop.directionCode &&
            candidate.zh?.trim() === zhKey &&
            candidate.en?.trim().toUpperCase() === enKey
        )
        : null
    if (byNameAndDirection) {
        return { ...stop, lat: byNameAndDirection.lat, long: byNameAndDirection.long }
    }

    const byName = operatorStops.find(candidate =>
        hasValidCoords(candidate) &&
        candidate.zh?.trim() === zhKey &&
        candidate.en?.trim().toUpperCase() === enKey
    )
    return byName ? { ...stop, lat: byName.lat, long: byName.long } : stop
}

const isValidStoredCustomRoute = route =>
    route &&
    typeof route === 'object' &&
    ['kmb', 'ctb'].includes(route.operator) &&
    validateCustomRouteNumber(route.route).valid &&
    typeof route.customId === 'string' &&
    route.customId.length > 0 &&
    Array.isArray(route.stops) &&
    route.stops.length >= MIN_CUSTOM_ROUTE_STOPS &&
    route.stops.every(stop => stop && typeof stop.id === 'string' && typeof stop.zh === 'string' && typeof stop.en === 'string')

export const loadStoredCustomRoutes = () => {
    if (typeof localStorage === 'undefined') {
        return { kmb: [], ctb: [] }
    }
    try {
        const raw = localStorage.getItem(CUSTOM_ROUTES_STORAGE_KEY)
        if (!raw) return { kmb: [], ctb: [] }
        const parsed = JSON.parse(raw)
        return {
            kmb: Array.isArray(parsed?.kmb) ? parsed.kmb.filter(isValidStoredCustomRoute) : [],
            ctb: Array.isArray(parsed?.ctb) ? parsed.ctb.filter(isValidStoredCustomRoute) : [],
        }
    } catch (error) {
        console.warn('Unable to load custom routes from localStorage:', error)
        return { kmb: [], ctb: [] }
    }
}

export const saveStoredCustomRoutes = (customRoutes) => {
    if (typeof localStorage === 'undefined') return
    try {
        localStorage.setItem(CUSTOM_ROUTES_STORAGE_KEY, JSON.stringify({
            kmb: Array.isArray(customRoutes?.kmb) ? customRoutes.kmb : [],
            ctb: Array.isArray(customRoutes?.ctb) ? customRoutes.ctb : [],
        }))
    } catch (error) {
        console.warn('Unable to save custom routes to localStorage:', error)
    }
}
