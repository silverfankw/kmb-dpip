const OSRM_API_BASE_URL = 'https://router.project-osrm.org'
const OSRM_DRIVING_BASE_URL = `${OSRM_API_BASE_URL}/route/v1/driving`
const OSRM_NEAREST_BASE_URL = `${OSRM_API_BASE_URL}/nearest/v1/driving`
const OSRM_TABLE_BASE_URL = `${OSRM_API_BASE_URL}/table/v1/driving`
const CSDI_BUS_ROUTE_FEATURE_URL =
    'https://portal.csdi.gov.hk/server/rest/services/common/td_rcd_1638844988873_41214/FeatureServer/0/query'
const DEFAULT_ROUTE_TIMEOUT_MS = 6000
const DEFAULT_REFINE_TIMEOUT_MS = 6000
const DEFAULT_CSDI_TIMEOUT_MS = 8000
const MAX_PATH_CACHE_SIZE = 100
const EARTH_RADIUS_METERS = 6371000
const METERS_PER_DEGREE_LAT = 111320
const CSDI_STOP_MATCH_MAX_METERS = 1000
const CSDI_OFF_ROUTE_STOP_METERS = 250
const CSDI_MAX_STOP_DISTANCE_METERS = 600
const CSDI_MAX_AVG_STOP_DISTANCE_METERS = 120
const CSDI_REVERSE_SAMPLE_COUNT = 60
const DETOUR_RATIO_THRESHOLD = 2.2
const DETOUR_EXCESS_METERS_THRESHOLD = 400
const MAX_REFINE_STOPS = 8
const NEAREST_CANDIDATE_COUNT = 6
const MAX_SNAP_CANDIDATE_RADIUS_METERS = 40
const MIN_REFINE_IMPROVEMENT_METERS = 50
const SNAP_DISTANCE_PENALTY_WEIGHT = 2

const roadPathCache = new Map()
const csdiRouteCache = new Map()

const toRadians = degrees => (degrees * Math.PI) / 180

const getLruCache = (cache, key) => {
    if (!cache?.has(key)) return undefined
    const value = cache.get(key)
    cache.delete(key)
    cache.set(key, value)
    return value
}

const setLruCache = (cache, key, value) => {
    if (!cache) return
    if (cache.has(key)) {
        cache.delete(key)
    } else if (cache.size >= MAX_PATH_CACHE_SIZE) {
        const oldestKey = cache.keys().next().value
        cache.delete(oldestKey)
    }
    cache.set(key, value)
}

export const getStopCoordinates = (stop) => {
    if (!stop || typeof stop !== 'object') return null
    const { lat, long } = stop
    if (
        typeof lat !== 'number' || !Number.isFinite(lat) ||
        typeof long !== 'number' || !Number.isFinite(long) ||
        Math.abs(lat) > 90 || Math.abs(long) > 180
    ) {
        return null
    }
    return { lat, lng: long }
}

export const calculateHaversineMeters = (from, to) => {
    const lat1 = toRadians(from.lat)
    const lat2 = toRadians(to.lat)
    const dLat = lat2 - lat1
    const dLng = toRadians(to.lng - from.lng)

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return EARTH_RADIUS_METERS * c
}

export const calculatePathDistanceMeters = (points = []) => {
    if (!Array.isArray(points) || points.length < 2) return 0
    let total = 0
    for (let index = 1; index < points.length; index += 1) {
        total += calculateHaversineMeters(points[index - 1], points[index])
    }
    return total
}

export const formatRouteDistance = (meters, language = 'zh') => {
    if (typeof meters !== 'number' || !Number.isFinite(meters) || meters < 0) {
        return ''
    }
    if (meters < 1000) {
        return `${Math.round(meters)} ${language === 'en' ? 'm' : '米'}`
    }
    return `${(meters / 1000).toFixed(1)} ${language === 'en' ? 'km' : '公里'}`
}

export const toGeoJsonFeatureCollection = (latLngCoordinates = [], properties = {}) => {
    if (!Array.isArray(latLngCoordinates) || latLngCoordinates.length < 2) {
        return null
    }
    return {
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                properties,
                geometry: {
                    type: 'LineString',
                    coordinates: latLngCoordinates.map(([lat, lng]) => [lng, lat]),
                },
            },
        ],
    }
}

export const buildStraightPathResult = (points = []) => {
    const coordinates = points.map(point => [point.lat, point.lng])
    return {
        coordinates,
        geojson: toGeoJsonFeatureCollection(coordinates, { mode: 'straight' }),
        distanceMeters: calculatePathDistanceMeters(points),
        mode: points.length >= 2 ? 'straight' : 'none',
    }
}

const dedupeConsecutivePoints = (points) => {
    const distinct = []
    for (const point of points) {
        const prev = distinct[distinct.length - 1]
        if (
            !prev ||
            Math.abs(prev.lat - point.lat) > 1e-6 ||
            Math.abs(prev.lng - point.lng) > 1e-6
        ) {
            distinct.push(point)
        }
    }
    return distinct
}

const buildCacheKey = (points) =>
    points.map(point => `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`).join(';')

const parseOsrmRouteResult = (data) => {
    const route = data?.code === 'Ok' && Array.isArray(data.routes) ? data.routes[0] : null
    const rawCoordinates = route?.geometry?.coordinates
    if (!Array.isArray(rawCoordinates) || rawCoordinates.length < 2) {
        return null
    }

    const coordinates = rawCoordinates
        .filter(pair => Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1]))
        .map(([lng, lat]) => [lat, lng])

    if (coordinates.length < 2) {
        return null
    }

    const distanceMeters = Number.isFinite(route.distance)
        ? route.distance
        : calculatePathDistanceMeters(coordinates.map(([lat, lng]) => ({ lat, lng })))

    return {
        coordinates,
        geojson: toGeoJsonFeatureCollection(coordinates, { mode: 'road' }),
        distanceMeters,
        mode: 'road',
    }
}

const findSuspiciousDetourStops = (points, legs) => {
    if (!Array.isArray(legs) || legs.length !== points.length - 1) return []
    const stopExcess = new Map()

    for (let index = 0; index < legs.length; index += 1) {
        const roadDist = legs[index]?.distance
        if (!Number.isFinite(roadDist)) continue
        const straightDist = calculateHaversineMeters(points[index], points[index + 1])
        const threshold = Math.max(
            straightDist * DETOUR_RATIO_THRESHOLD,
            straightDist + DETOUR_EXCESS_METERS_THRESHOLD
        )
        if (roadDist > threshold) {
            const excess = roadDist - straightDist
            stopExcess.set(index, (stopExcess.get(index) ?? 0) + excess)
            stopExcess.set(index + 1, (stopExcess.get(index + 1) ?? 0) + excess)
        }
    }

    return [...stopExcess.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_REFINE_STOPS)
        .map(([idx]) => idx)
}

const dedupeNearestWaypoints = (waypoints = []) => {
    const seen = new Set()
    const deduped = []
    for (const wp of waypoints) {
        if (!wp?.hint || !Array.isArray(wp.location) || wp.location.length < 2) continue
        if (seen.has(wp.hint)) continue
        const snapDistance = Number.isFinite(wp.distance) ? wp.distance : 0
        if (deduped.length > 0 && snapDistance > MAX_SNAP_CANDIDATE_RADIUS_METERS) continue
        seen.add(wp.hint)
        deduped.push({ location: wp.location, hint: wp.hint, distance: snapDistance })
    }
    return deduped
}

const refineSnappedRoadRoute = async (
    distinctPoints,
    initialData,
    initialResult,
    { fetchImpl, signal, timeoutMs }
) => {
    const initialRoute = initialData?.routes?.[0]
    const initialWaypoints = initialData?.waypoints
    if (
        !initialRoute ||
        !Array.isArray(initialWaypoints) ||
        initialWaypoints.length !== distinctPoints.length ||
        !initialWaypoints.every(wp => wp?.hint && Array.isArray(wp.location) && wp.location.length >= 2)
    ) {
        return null
    }

    const refineIndices = findSuspiciousDetourStops(distinctPoints, initialRoute.legs)
    if (refineIndices.length === 0) return null

    const controller = new AbortController()
    const onAbort = () => controller.abort()
    if (signal) {
        if (signal.aborted) {
            throw new DOMException('Aborted', 'AbortError')
        }
        signal.addEventListener('abort', onAbort, { once: true })
    }
    const timeoutId = setTimeout(() => controller.abort(), Math.min(timeoutMs, DEFAULT_REFINE_TIMEOUT_MS))

    try {
        const candidates = initialWaypoints.map(wp => [{
            location: wp.location,
            hint: wp.hint,
            distance: Number.isFinite(wp.distance) ? wp.distance : 0,
        }])

        await Promise.all(refineIndices.map(async (idx) => {
            const point = distinctPoints[idx]
            const url = `${OSRM_NEAREST_BASE_URL}/${point.lng},${point.lat}?number=${NEAREST_CANDIDATE_COUNT}`
            const response = await fetchImpl(url, { signal: controller.signal })
            if (!response?.ok) return
            const data = await response.json()
            if (data?.code !== 'Ok' || !Array.isArray(data.waypoints)) return
            const deduped = dedupeNearestWaypoints(data.waypoints)
            if (deduped.length > 0) {
                candidates[idx] = deduped
            }
        }))

        const affectedLegs = []
        for (let i = 0; i < distinctPoints.length - 1; i += 1) {
            if (candidates[i].length > 1 || candidates[i + 1].length > 1) {
                affectedLegs.push(i)
            }
        }
        if (affectedLegs.length === 0) return null

        const legMatrices = new Map()
        await Promise.all(affectedLegs.map(async (legIndex) => {
            const src = candidates[legIndex]
            const dst = candidates[legIndex + 1]
            const combined = [...src, ...dst]
            const coords = combined.map(wp => `${wp.location[0]},${wp.location[1]}`).join(';')
            const hints = combined.map(wp => wp.hint).join(';')
            const sources = src.map((_, k) => k).join(';')
            const destinations = dst.map((_, k) => src.length + k).join(';')
            const url = `${OSRM_TABLE_BASE_URL}/${coords}?sources=${sources}&destinations=${destinations}&annotations=distance&hints=${encodeURIComponent(hints)}`
            const response = await fetchImpl(url, { signal: controller.signal })
            if (!response?.ok) return
            const table = await response.json()
            if (table?.code === 'Ok' && Array.isArray(table.distances)) {
                legMatrices.set(legIndex, table.distances)
            }
        }))

        if (legMatrices.size === 0) return null

        // Shortest-path DP selects one consistent snapped road edge per stop across adjacent legs.
        const count = distinctPoints.length
        const dp = candidates.map(list => list.map(() => Infinity))
        const prev = candidates.map(list => list.map(() => 0))
        for (let c = 0; c < candidates[0].length; c += 1) {
            dp[0][c] = candidates[0][c].distance * SNAP_DISTANCE_PENALTY_WEIGHT
        }

        for (let i = 0; i < count - 1; i += 1) {
            const matrix = legMatrices.get(i)
            const fallbackEdge = initialRoute.legs[i]?.distance
            for (let a = 0; a < candidates[i].length; a += 1) {
                if (!Number.isFinite(dp[i][a])) continue
                for (let b = 0; b < candidates[i + 1].length; b += 1) {
                    const edgeDist = matrix ? matrix[a]?.[b] : fallbackEdge
                    if (typeof edgeDist !== 'number' || !Number.isFinite(edgeDist)) continue
                    const nextCost = dp[i][a] + edgeDist + candidates[i + 1][b].distance * SNAP_DISTANCE_PENALTY_WEIGHT
                    if (nextCost < dp[i + 1][b]) {
                        dp[i + 1][b] = nextCost
                        prev[i + 1][b] = a
                    }
                }
            }
        }

        let bestLast = 0
        for (let c = 1; c < dp[count - 1].length; c += 1) {
            if (dp[count - 1][c] < dp[count - 1][bestLast]) {
                bestLast = c
            }
        }
        if (!Number.isFinite(dp[count - 1][bestLast])) return null

        const chosen = new Array(count)
        chosen[count - 1] = bestLast
        for (let i = count - 1; i > 0; i -= 1) {
            chosen[i - 1] = prev[i][chosen[i]]
        }

        let estimatedRoadDist = 0
        let changedAnyHint = false
        for (let i = 0; i < count; i += 1) {
            if (candidates[i][chosen[i]].hint !== initialWaypoints[i].hint) {
                changedAnyHint = true
            }
            if (i < count - 1) {
                const matrix = legMatrices.get(i)
                const edgeDist = matrix ? matrix[chosen[i]]?.[chosen[i + 1]] : initialRoute.legs[i]?.distance
                if (!Number.isFinite(edgeDist)) return null
                estimatedRoadDist += edgeDist
            }
        }

        if (!changedAnyHint || initialResult.distanceMeters - estimatedRoadDist < MIN_REFINE_IMPROVEMENT_METERS) {
            return null
        }

        const chosenWaypoints = chosen.map((c, idx) => candidates[idx][c])
        const coordsParam = chosenWaypoints.map(wp => `${wp.location[0]},${wp.location[1]}`).join(';')
        const hintsParam = chosenWaypoints.map(wp => wp.hint).join(';')
        const finalUrl = `${OSRM_DRIVING_BASE_URL}/${coordsParam}?overview=full&geometries=geojson&hints=${encodeURIComponent(hintsParam)}`
        const finalResponse = await fetchImpl(finalUrl, { signal: controller.signal })
        if (!finalResponse?.ok) return null

        const finalData = await finalResponse.json()
        const refinedResult = parseOsrmRouteResult(finalData)
        if (!refinedResult || refinedResult.distanceMeters >= initialResult.distanceMeters) {
            return null
        }

        return refinedResult
    } catch (error) {
        if (signal?.aborted) {
            throw error
        }
        return null
    } finally {
        clearTimeout(timeoutId)
        if (signal) {
            signal.removeEventListener('abort', onAbort)
        }
    }
}

export const fetchShortestRoadPath = async (
    points = [],
    {
        signal,
        fetchImpl = fetch,
        timeoutMs = DEFAULT_ROUTE_TIMEOUT_MS,
        cache = roadPathCache,
    } = {}
) => {
    if (!Array.isArray(points) || points.length < 2) {
        return buildStraightPathResult(points)
    }

    const distinctPoints = dedupeConsecutivePoints(points)
    if (distinctPoints.length < 2) {
        return buildStraightPathResult(points)
    }

    const cacheKey = buildCacheKey(distinctPoints)
    const cachedRoadPath = getLruCache(cache, cacheKey)
    if (cachedRoadPath !== undefined) {
        return cachedRoadPath
    }

    const controller = new AbortController()
    const onAbort = () => controller.abort()
    if (signal) {
        if (signal.aborted) {
            throw new DOMException('Aborted', 'AbortError')
        }
        signal.addEventListener('abort', onAbort, { once: true })
    }
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    let initialData = null
    let initialResult = null
    try {
        const waypoints = distinctPoints.map(point => `${point.lng},${point.lat}`).join(';')
        const url = `${OSRM_DRIVING_BASE_URL}/${waypoints}?overview=full&geometries=geojson`
        const response = await fetchImpl(url, { signal: controller.signal })
        if (!response?.ok) {
            return buildStraightPathResult(points)
        }

        initialData = await response.json()
        initialResult = parseOsrmRouteResult(initialData)
        if (!initialResult) {
            return buildStraightPathResult(points)
        }
    } catch (error) {
        if (signal?.aborted) {
            throw error
        }
        return buildStraightPathResult(points)
    } finally {
        clearTimeout(timeoutId)
        if (signal) {
            signal.removeEventListener('abort', onAbort)
        }
    }

    const refinedResult = await refineSnappedRoadRoute(distinctPoints, initialData, initialResult, {
        fetchImpl,
        signal,
        timeoutMs,
    })
    const result = refinedResult ?? initialResult

    setLruCache(cache, cacheKey, result)

    return result
}

const iterGeometryCoords = (geometry, visitor) => {
    if (!geometry || !Array.isArray(geometry.coordinates)) return
    if (geometry.type === 'LineString') {
        geometry.coordinates.forEach(pair => {
            if (Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1])) {
                visitor(pair[0], pair[1])
            }
        })
    } else if (geometry.type === 'MultiLineString') {
        geometry.coordinates.forEach(line => {
            if (!Array.isArray(line)) return
            line.forEach(pair => {
                if (Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1])) {
                    visitor(pair[0], pair[1])
                }
            })
        })
    }
}

export const calculateGeoJsonBounds = (geojson, extraPoints = []) => {
    let minLng = Infinity
    let minLat = Infinity
    let maxLng = -Infinity
    let maxLat = -Infinity

    const expand = (lng, lat) => {
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) return
        if (lng < minLng) minLng = lng
        if (lng > maxLng) maxLng = lng
        if (lat < minLat) minLat = lat
        if (lat > maxLat) maxLat = lat
    }

    if (geojson?.type === 'FeatureCollection' && Array.isArray(geojson.features)) {
        geojson.features.forEach(feature => iterGeometryCoords(feature?.geometry, expand))
    } else if (geojson?.type === 'Feature') {
        iterGeometryCoords(geojson.geometry, expand)
    }

    if (Array.isArray(extraPoints)) {
        extraPoints.forEach(point => {
            if (Array.isArray(point) && point.length >= 2) {
                expand(point[1], point[0])
            } else if (point && Number.isFinite(point.lat) && Number.isFinite(point.lng)) {
                expand(point.lng, point.lat)
            }
        })
    }

    if (!Number.isFinite(minLng)) return null
    return [
        [minLng, minLat],
        [maxLng, maxLat],
    ]
}

export const calculateGeoJsonLengthMeters = (geojson) => {
    if (!geojson || !Array.isArray(geojson.features)) return 0
    let total = 0
    const addLineLength = (line) => {
        if (!Array.isArray(line) || line.length < 2) return
        for (let i = 1; i < line.length; i += 1) {
            const [lng1, lat1] = line[i - 1]
            const [lng2, lat2] = line[i]
            if (Number.isFinite(lat1) && Number.isFinite(lng1) && Number.isFinite(lat2) && Number.isFinite(lng2)) {
                total += calculateHaversineMeters({ lat: lat1, lng: lng1 }, { lat: lat2, lng: lng2 })
            }
        }
    }

    geojson.features.forEach(feature => {
        const geom = feature?.geometry
        if (!geom || !Array.isArray(geom.coordinates)) return
        if (geom.type === 'LineString') {
            addLineLength(geom.coordinates)
        } else if (geom.type === 'MultiLineString') {
            geom.coordinates.forEach(addLineLength)
        }
    })
    return total
}

const extractFeatureEndpoints = (feature) => {
    const geom = feature?.geometry
    if (!geom || !Array.isArray(geom.coordinates)) return null
    let first = null
    let last = null
    if (geom.type === 'LineString' && geom.coordinates.length >= 2) {
        first = geom.coordinates[0]
        last = geom.coordinates[geom.coordinates.length - 1]
    } else if (geom.type === 'MultiLineString' && geom.coordinates.length >= 1) {
        const firstLine = geom.coordinates.find(line => Array.isArray(line) && line.length > 0)
        const lastLine = [...geom.coordinates].reverse().find(line => Array.isArray(line) && line.length > 0)
        first = firstLine?.[0]
        last = lastLine?.[lastLine.length - 1]
    }
    if (!Array.isArray(first) || !Array.isArray(last)) return null
    return {
        start: { lat: first[1], lng: first[0] },
        end: { lat: last[1], lng: last[0] },
    }
}

const normalizePlaceName = (value = '') =>
    String(value)
        .toUpperCase()
        .replace(/\(CIRCULAR\)|\(循環線\)|總站|BUS TERMINUS|PUBLIC TRANSPORT INTERCHANGE|PTI/g, '')
        .replace(/[\s()（）\-_/.,·]+/g, '')
        .trim()

const scoreNameSimilarity = (a, b) => {
    const na = normalizePlaceName(a)
    const nb = normalizePlaceName(b)
    if (!na || !nb) return 0
    if (na === nb) return 3
    if (na.includes(nb) || nb.includes(na)) return 2
    return 0
}

const matchesOperatorCode = (companyCode = '', operator = 'kmb') => {
    const codes = String(companyCode)
        .toUpperCase()
        .split('+')
        .map(s => s.trim())
        .filter(Boolean)
    if (operator === 'ctb') {
        return codes.includes('CTB')
    }
    return codes.includes('KMB') || codes.includes('LWB')
}

const getGeometryLines = (geometry) => {
    if (!geometry || !Array.isArray(geometry.coordinates)) return []
    if (geometry.type === 'LineString') {
        return geometry.coordinates.length >= 2 ? [geometry.coordinates] : []
    }
    if (geometry.type === 'MultiLineString') {
        return geometry.coordinates.filter(line => Array.isArray(line) && line.length >= 2)
    }
    return []
}

const pointToSegmentMeters = (point, segStart, segEnd) => {
    const mPerDegLng = METERS_PER_DEGREE_LAT * Math.cos(toRadians(point.lat))
    const ax = (segStart[0] - point.lng) * mPerDegLng
    const ay = (segStart[1] - point.lat) * METERS_PER_DEGREE_LAT
    const bx = (segEnd[0] - point.lng) * mPerDegLng
    const by = (segEnd[1] - point.lat) * METERS_PER_DEGREE_LAT
    const dx = bx - ax
    const dy = by - ay
    const lenSq = dx * dx + dy * dy
    const t = lenSq > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq)) : 0
    return Math.hypot(ax + t * dx, ay + t * dy)
}

const minDistanceToLinesMeters = (point, lines) => {
    let min = Infinity
    for (const line of lines) {
        for (let i = 1; i < line.length; i += 1) {
            const d = pointToSegmentMeters(point, line[i - 1], line[i])
            if (d < min) min = d
        }
    }
    return min
}

const sampleLinesByDistance = (lines, maxSamples = CSDI_REVERSE_SAMPLE_COUNT) => {
    const segments = []
    let totalLength = 0
    for (const line of lines) {
        for (let i = 1; i < line.length; i += 1) {
            const [lng1, lat1] = line[i - 1]
            const [lng2, lat2] = line[i]
            if (
                !Number.isFinite(lat1) || !Number.isFinite(lng1) ||
                !Number.isFinite(lat2) || !Number.isFinite(lng2)
            ) {
                continue
            }
            const length = calculateHaversineMeters({ lat: lat1, lng: lng1 }, { lat: lat2, lng: lng2 })
            segments.push({ lng1, lat1, lng2, lat2, startDist: totalLength, length })
            totalLength += length
        }
    }

    if (segments.length === 0) return []
    if (totalLength === 0) {
        return [{ lat: segments[0].lat1, lng: segments[0].lng1 }]
    }

    const samples = []
    let segIndex = 0
    const count = Math.max(2, maxSamples)
    for (let s = 0; s < count; s += 1) {
        const target = (totalLength * s) / (count - 1)
        while (segIndex < segments.length - 1 && segments[segIndex].startDist + segments[segIndex].length < target) {
            segIndex += 1
        }
        const seg = segments[segIndex]
        const ratio = seg.length > 0 ? Math.max(0, Math.min(1, (target - seg.startDist) / seg.length)) : 0
        samples.push({
            lat: seg.lat1 + (seg.lat2 - seg.lat1) * ratio,
            lng: seg.lng1 + (seg.lng2 - seg.lng1) * ratio,
        })
    }
    return samples
}

const findPrimaryCsdiRouteId = (candidates = []) => {
    const seqsByRouteId = new Map()
    let minNumericId = Infinity
    let fallbackId = null

    for (const feature of candidates) {
        const routeId = feature?.properties?.ROUTE_ID
        if (routeId == null) continue
        if (!seqsByRouteId.has(routeId)) {
            seqsByRouteId.set(routeId, new Set())
        }
        seqsByRouteId.get(routeId).add(feature?.properties?.ROUTE_SEQ)
        const numericId = Number(routeId)
        if (Number.isFinite(numericId) && numericId < minNumericId) {
            minNumericId = numericId
            fallbackId = routeId
        }
    }

    for (const [routeId, seqs] of seqsByRouteId.entries()) {
        if (seqs.has(1) && seqs.has(2)) return routeId
    }
    return fallbackId
}

export const matchCsdiRouteFeature = (features = [], { operator = 'kmb', routeDetail = null, stops = [] } = {}) => {
    if (!Array.isArray(features) || features.length === 0) return null

    const operatorMatches = features.filter(f => matchesOperatorCode(f?.properties?.COMPANY_CODE, operator))
    const candidates = operatorMatches.length > 0 ? operatorMatches : features

    const mappedStops = stops
        .map(stop => getStopCoordinates(stop))
        .filter(Boolean)

    if (mappedStops.length >= 2) {
        const firstStop = mappedStops[0]
        const lastStop = mappedStops[mappedStops.length - 1]
        const stopCorridor = [mappedStops.map(point => [point.lng, point.lat])]
        const maxOffRouteStops = Math.max(1, Math.floor(mappedStops.length * 0.1))
        const primaryRouteId = findPrimaryCsdiRouteId(candidates)
        const hasServiceType = operator === 'kmb' && Boolean(routeDetail?.service_type)
        const isSpecialDeparture = hasServiceType && String(routeDetail.service_type) !== '1'
        const expectedSeq = routeDetail?.bound === 'O' ? 1 : routeDetail?.bound === 'I' ? 2 : null

        let bestFeature = null
        let bestScore = Infinity

        for (const feature of candidates) {
            const endpoints = extractFeatureEndpoints(feature)
            if (!endpoints) continue
            const startDist = calculateHaversineMeters(endpoints.start, firstStop)
            const endDist = calculateHaversineMeters(endpoints.end, lastStop)
            if (startDist > CSDI_STOP_MATCH_MAX_METERS || endDist > CSDI_STOP_MATCH_MAX_METERS) {
                continue
            }

            const lines = getGeometryLines(feature.geometry)
            if (lines.length === 0) continue

            let totalStopDist = 0
            let maxStopDist = 0
            let offRouteCount = 0
            for (const stop of mappedStops) {
                const dist = minDistanceToLinesMeters(stop, lines)
                totalStopDist += dist
                if (dist > maxStopDist) maxStopDist = dist
                if (dist > CSDI_OFF_ROUTE_STOP_METERS) offRouteCount += 1
            }

            const avgStopDist = totalStopDist / mappedStops.length
            if (
                avgStopDist > CSDI_MAX_AVG_STOP_DISTANCE_METERS ||
                maxStopDist > CSDI_MAX_STOP_DISTANCE_METERS ||
                offRouteCount > maxOffRouteStops
            ) {
                continue
            }

            const samples = sampleLinesByDistance(lines, CSDI_REVERSE_SAMPLE_COUNT)
            let totalRevDist = 0
            let maxRevDist = 0
            for (const sample of samples) {
                const dist = minDistanceToLinesMeters(sample, stopCorridor)
                totalRevDist += dist
                if (dist > maxRevDist) maxRevDist = dist
            }
            const avgRevDist = samples.length > 0 ? totalRevDist / samples.length : 0

            const routeId = feature?.properties?.ROUTE_ID
            const isPrimary = primaryRouteId != null && routeId === primaryRouteId
            let serviceTieBreaker = 0
            if (hasServiceType && candidates.length > 1) {
                if (isSpecialDeparture) {
                    serviceTieBreaker = isPrimary ? 35 : -35
                } else {
                    const seqMatch = expectedSeq && feature?.properties?.ROUTE_SEQ === expectedSeq
                    serviceTieBreaker = isPrimary ? (seqMatch ? -40 : -35) : 35
                }
            }

            const score =
                avgStopDist * 4 +
                maxStopDist * 0.5 +
                avgRevDist * 1.5 +
                maxRevDist * 0.15 +
                (startDist + endDist) * 0.25 +
                serviceTieBreaker

            if (score < bestScore) {
                bestScore = score
                bestFeature = feature
            }
        }

        // Do not fall back to an unrelated normal CSDI feature when stop coordinates are available;
        // returning null lets resolveRoutePath fall back to road routing along the actual stops.
        return bestFeature
    }

    if (routeDetail) {
        let bestFeature = null
        let bestScore = -1
        const expectedSeq = routeDetail.bound === 'O' ? 1 : routeDetail.bound === 'I' ? 2 : null

        for (const feature of candidates) {
            const p = feature?.properties ?? {}
            const origScore = Math.max(
                scoreNameSimilarity(routeDetail.orig_tc, p.ST_STOP_NAMEC),
                scoreNameSimilarity(routeDetail.orig_en, p.ST_STOP_NAMEE)
            )
            const destScore = Math.max(
                scoreNameSimilarity(routeDetail.dest_tc, p.ED_STOP_NAMEC),
                scoreNameSimilarity(routeDetail.dest_en, p.ED_STOP_NAMEE)
            )
            const seqBonus = expectedSeq && p.ROUTE_SEQ === expectedSeq ? 0.5 : 0
            const total = origScore + destScore + seqBonus
            if (total > bestScore) {
                bestScore = total
                bestFeature = feature
            }
        }
        if (bestFeature && bestScore > 0) return bestFeature
    }

    return candidates[0] ?? null
}

export const fetchOfficialRoutePath = async (
    { operator = 'kmb', routeDetail = null, stops = [] } = {},
    {
        signal,
        fetchImpl = fetch,
        timeoutMs = DEFAULT_CSDI_TIMEOUT_MS,
        cache = csdiRouteCache,
    } = {}
) => {
    const routeCode = typeof routeDetail?.route === 'string' ? routeDetail.route.trim().toUpperCase() : ''
    if (!routeCode) return null

    let data = getLruCache(cache, routeCode)
    if (!data) {
        const controller = new AbortController()
        const onAbort = () => controller.abort()
        if (signal) {
            if (signal.aborted) {
                throw new DOMException('Aborted', 'AbortError')
            }
            signal.addEventListener('abort', onAbort, { once: true })
        }
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

        try {
            const escapedRoute = routeCode.replace(/'/g, "''")
            const params = new URLSearchParams({
                where: `ROUTE_NAMEE='${escapedRoute}'`,
                outFields: 'ROUTE_ID,ROUTE_NAMEE,COMPANY_CODE,ROUTE_SEQ,ST_STOP_NAMEC,ED_STOP_NAMEC,ST_STOP_NAMEE,ED_STOP_NAMEE,Shape__Length',
                outSR: '4326',
                f: 'geojson',
            })
            const url = `${CSDI_BUS_ROUTE_FEATURE_URL}?${params.toString()}`
            const response = await fetchImpl(url, { signal: controller.signal })
            if (!response?.ok) return null
            data = await response.json()
            if (Array.isArray(data?.features) && data.features.length > 0) {
                setLruCache(cache, routeCode, data)
            }
        } catch (error) {
            if (signal?.aborted || error?.name === 'AbortError') {
                throw error
            }
            return null
        } finally {
            clearTimeout(timeoutId)
            if (signal) {
                signal.removeEventListener('abort', onAbort)
            }
        }
    }

    const matched = matchCsdiRouteFeature(data?.features, { operator, routeDetail, stops })
    if (!matched?.geometry) return null

    const geojson = {
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                properties: { ...(matched.properties ?? {}), mode: 'official' },
                geometry: matched.geometry,
            },
        ],
    }

    const shapeLength = Number(matched.properties?.Shape__Length)
    const distanceMeters = Number.isFinite(shapeLength) && shapeLength > 0
        ? shapeLength
        : calculateGeoJsonLengthMeters(geojson)

    return {
        mode: 'official',
        geojson,
        distanceMeters,
        coordinates: [],
    }
}

export const resolveRoutePath = async (
    { isOfficial = false, operator = 'kmb', routeDetail = null, stops = [] } = {},
    options = {}
) => {
    if (isOfficial && routeDetail?.route) {
        const official = await fetchOfficialRoutePath({ operator, routeDetail, stops }, options)
        if (official) return official
    }

    const mappedPoints = stops
        .map(stop => getStopCoordinates(stop))
        .filter(Boolean)

    if (mappedPoints.length >= 2) {
        return fetchShortestRoadPath(mappedPoints, options)
    }

    return {
        mode: 'none',
        geojson: null,
        distanceMeters: 0,
        coordinates: [],
    }
}
