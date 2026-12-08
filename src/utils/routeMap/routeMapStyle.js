export const OPENFREEMAP_STYLE_URLS = {
    light: 'https://tiles.openfreemap.org/styles/positron',
    night: 'https://tiles.openfreemap.org/styles/dark',
}

export const HK_LANDSD_LABEL_URL_TEMPLATE =
    'https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/label/hk/{lang}/WGS84/{z}/{x}/{y}.png'

const LANDS_ATTRIBUTION =
    '&copy; <a href="https://api.portal.hkmapservice.gov.hk/disclaimer" target="_blank" rel="noreferrer">Lands Department</a>'
const OSM_ATTRIBUTION =
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'

const LANDS_SOURCE_ID = 'hk-lands-labels'
const LANDS_LAYER_ID = 'hk-lands-labels'
export const ROUTE_ARROW_IMAGE_ID = 'route-arrow'

export const OPERATOR_ROUTE_COLORS = {
    kmb: {
        light: { fill: '#e11d48', casing: '#ffffff' },
        night: { fill: '#f43f5e', casing: '#0f172a' },
    },
    ctb: {
        light: { fill: '#d97706', casing: '#ffffff' },
        night: { fill: '#fbbf24', casing: '#0f172a' },
    },
}

const rawStyleCache = new Map()

export const getLandsDepartmentLabelUrl = (language = 'zh') =>
    HK_LANDSD_LABEL_URL_TEMPLATE.replace('{lang}', language === 'en' ? 'en' : 'tc')

export const getOperatorRouteColors = (operator = 'kmb', uiMode = 'night') => {
    const palette = OPERATOR_ROUTE_COLORS[operator] ?? OPERATOR_ROUTE_COLORS.kmb
    return palette[uiMode === 'light' ? 'light' : 'night']
}

export const buildFallbackMapStyle = ({ uiMode = 'night', language = 'zh', includeHkLabels = true } = {}) => {
    const isLight = uiMode === 'light'
    const sources = {}
    const layers = [
        {
            id: 'background',
            type: 'background',
            paint: {
                'background-color': isLight ? '#e2e8f0' : '#0f172a',
            },
        },
    ]

    if (includeHkLabels) {
        sources[LANDS_SOURCE_ID] = {
            type: 'raster',
            tiles: [getLandsDepartmentLabelUrl(language)],
            tileSize: 256,
            maxzoom: 20,
            attribution: `${OSM_ATTRIBUTION} | ${LANDS_ATTRIBUTION}`,
        }
        layers.push({
            id: LANDS_LAYER_ID,
            type: 'raster',
            source: LANDS_SOURCE_ID,
        })
    }

    return {
        version: 8,
        name: `kmb-dpip-fallback-${isLight ? 'light' : 'night'}`,
        sources,
        layers,
    }
}

export const applyHkLabelsToStyle = (
    baseStyle,
    { language = 'zh', includeHkLabels = true } = {}
) => {
    if (!baseStyle || typeof baseStyle !== 'object') {
        return buildFallbackMapStyle({ language, includeHkLabels })
    }

    const style = JSON.parse(JSON.stringify(baseStyle))
    style.sources = style.sources && typeof style.sources === 'object' ? style.sources : {}
    style.layers = Array.isArray(style.layers) ? style.layers : []

    if (includeHkLabels) {
        style.layers = style.layers.map(layer => {
            if (layer?.type === 'symbol' && layer.layout && 'text-field' in layer.layout) {
                return {
                    ...layer,
                    layout: {
                        ...layer.layout,
                        visibility: 'none',
                    },
                }
            }
            return layer
        })

        style.sources[LANDS_SOURCE_ID] = {
            type: 'raster',
            tiles: [getLandsDepartmentLabelUrl(language)],
            tileSize: 256,
            maxzoom: 20,
            attribution: LANDS_ATTRIBUTION,
        }

        style.layers.push({
            id: LANDS_LAYER_ID,
            type: 'raster',
            source: LANDS_SOURCE_ID,
        })
    }

    return style
}

export const fetchRouteMapStyle = async ({
    uiMode = 'night',
    language = 'zh',
    includeHkLabels = true,
    fetchImpl = fetch,
    cache = rawStyleCache,
    signal,
} = {}) => {
    const modeKey = uiMode === 'light' ? 'light' : 'night'

    if (cache?.has(modeKey)) {
        return applyHkLabelsToStyle(cache.get(modeKey), { language, includeHkLabels })
    }

    try {
        const response = await fetchImpl(OPENFREEMAP_STYLE_URLS[modeKey], { signal })
        if (!response?.ok) {
            throw new Error(`Map style request failed: HTTP ${response?.status}`)
        }
        const baseStyle = await response.json()
        if (!baseStyle || !Array.isArray(baseStyle.layers)) {
            throw new Error('Invalid MapLibre style JSON')
        }
        cache?.set(modeKey, baseStyle)
        return applyHkLabelsToStyle(baseStyle, { language, includeHkLabels })
    } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') {
            throw error
        }
        return buildFallbackMapStyle({ uiMode: modeKey, language, includeHkLabels })
    }
}

export const createRouteArrowImageData = () => {
    if (typeof document === 'undefined') return null
    const size = 24
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.beginPath()
    ctx.moveTo(size * 0.28, size * 0.18)
    ctx.lineTo(size * 0.82, size * 0.5)
    ctx.lineTo(size * 0.28, size * 0.82)
    ctx.closePath()
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)'
    ctx.lineWidth = size * 0.1
    ctx.lineJoin = 'round'
    ctx.fill()
    ctx.stroke()

    return ctx.getImageData(0, 0, size, size)
}
