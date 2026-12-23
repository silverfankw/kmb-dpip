const OPERATOR_TYPE_ALIASES = {
    kmb: {},
    ctb: {
        '88R': 'RESI',
    },
}

export const EXCLUSIVE_ROUTE_TYPE_GROUPS = [
    ['XHT', 'EHC', 'WHC', 'XHEC'],
]

export const ROUTE_TYPE_DEFINITIONS = {
    kmb: [
        // Row 1: core, tunnels, overnight, premium
        { code: 'REG', en: 'Regular', zh: '日常', dotColor: '#94a3b8', row: 1 },
        { code: 'EXPR', en: 'Express', zh: '特快／半直通', dotColor: '#F59E0B', row: 1 },
        { code: 'RUSH', en: 'Peak Hours', zh: '繁忙時間限定', dotColor: '#8B5CF6', row: 1 },
        { code: 'XHT', en: 'Cross Harbour Tunnel', zh: '紅隧', dotColor: '#CF0001', row: 1 },
        { code: 'EHC', en: 'Eastern Harbour Crossing', zh: '東隧', dotColor: '#CF0001', row: 1 },
        { code: 'WHC', en: 'Western Harbour Crossing', zh: '西隧', dotColor: '#027233', row: 1 },
        { code: 'OVN', en: 'Overnight', zh: '通宵', dotColor: '#18181b', dotRing: '#94a3b8', row: 1 },
        { code: 'PREM', en: 'Premium', zh: '豪華', dotColor: '#DFA642', row: 1 },
        { code: 'HOSP', en: 'Hospital', zh: '醫院', dotColor: '#FF0000', row: 1 },
        // Row 2: airport, border, shuttle, external, disney, tourism
        { code: 'AIR', en: 'Airport', zh: '機場', dotColor: '#0A2163', dotRing: '#FFFF00', row: 2 },
        { code: 'AOVN', en: 'Airport Overnight', zh: '機場通宵', dotColor: '#18181b', dotRing: '#DED702', row: 2 },
        { code: 'BDR', en: 'Border', zh: '口岸', dotColor: '#CF0001', row: 2 },
        { code: 'SHTL', en: 'Airport Shuttle', zh: '機場島穿梭', dotColor: '#EB5136', dotRing: '#0E2775', row: 2 },
        { code: 'EXT', en: 'Tung Chung External', zh: '東涌對外', dotColor: '#ff5000', row: 2 },
        { code: 'DSNY', en: 'Disney', zh: '迪士尼散場', dotColor: '#146FD1', row: 2 },
        { code: 'DLR8', en: 'Disney R8', zh: '迪士尼接駁', dotColor: '#72C8E5', dotRing: '#1C2EB5', row: 2 },
        { code: 'HKTR', en: 'Tourism KMB', zh: '九巴遊香港', dotColor: '#00AEEE', row: 2 },
        // Row 3: events, seasonal, pet
        { code: 'AWE', en: 'Asia-World Expo', zh: '博覽館活動限定', dotColor: '#6F2F9F', row: 3 },
        { code: 'HORS', en: 'Horse Racing Day', zh: '賽馬日限定', dotColor: '#16A34A', row: 3 },
        { code: 'KTSP', en: 'Kai Tak Sports Park', zh: '啟德體育園活動限定', dotColor: '#0EA5E9', row: 3 },
        { code: 'CMCY', en: 'Ching Ming & Chung Yeung', zh: '春秋兩祭限定', dotColor: '#64748B', row: 3 },
        { code: 'MRTH', en: 'Marathon', zh: '馬拉松活動限定', dotColor: '#CF0001', row: 3 },
        { code: 'PET', en: 'Pet', zh: '寵物巴士', dotColor: '#E11D74', row: 3 },
    ],
    ctb: [
        // Row 1: core, tunnels, overnight, residential, heritage, peak
        { code: 'REG', en: 'Regular', zh: '日常', dotColor: '#0059BD', row: 1 },
        { code: 'EXPR', en: 'Express', zh: '特快／半直通', dotColor: '#F59E0B', row: 1 },
        { code: 'RUSH', en: 'Peak Hours', zh: '繁忙時間限定', dotColor: '#8B5CF6', row: 1 },
        { code: 'XHT', en: 'Cross Harbour Tunnel', zh: '紅隧', dotColor: '#CF0001', row: 1 },
        { code: 'EHC', en: 'Eastern Harbour Crossing', zh: '東隧', dotColor: '#CF0001', row: 1 },
        { code: 'XHEC', en: 'XHT / EHC', zh: '紅隧／東隧', dotColor: '#CF0001', row: 1 },
        { code: 'WHC', en: 'Western Harbour Crossing', zh: '西隧', dotColor: '#009140', row: 1 },
        { code: 'OVN', en: 'Overnight', zh: '通宵', dotColor: '#18181b', dotRing: '#FFFF00', row: 1 },
        { code: 'RESI', en: 'Residential', zh: '居民接駁', dotColor: '#CF0001', row: 1 },
        { code: 'HERI', en: 'Heritage', zh: '觀光城巴', dotColor: '#F78325', row: 1 },
        { code: 'PEAK', en: 'Peak', zh: '山頂', dotColor: '#3CC3D9', row: 1 },
        { code: 'HOSP', en: 'Hospital', zh: '醫院', dotColor: '#FF0000', row: 1 },
        // Row 2: airport, border, external, disney
        { code: 'AIR', en: 'Airport', zh: '機場', dotColor: '#BB2B44', row: 2 },
        { code: 'AOVN', en: 'Airport Overnight', zh: '機場通宵', dotColor: '#18181b', dotRing: '#BB2B44', row: 2 },
        { code: 'BDR', en: 'Border', zh: '口岸', dotColor: '#CF0001', row: 2 },
        { code: 'EXTK', en: 'External (Kowloon)', zh: '東涌對九龍', dotColor: '#BF231E', row: 2 },
        { code: 'EXTI', en: 'External (HK Island)', zh: '東涌對港島', dotColor: '#009140', row: 2 },
        { code: 'DLR8', en: 'Disney R8', zh: '迪士尼接駁', dotColor: '#72C8E5', dotRing: '#1C2EB5', row: 2 },
        // Row 3: events
        { code: 'AWE', en: 'Asia-World Expo', zh: '博覽館活動限定', dotColor: '#6F2F9F', row: 3 },
    ],
}

const routeTypeLookupByOperator = Object.fromEntries(
    Object.entries(ROUTE_TYPE_DEFINITIONS).map(([operator, definitions]) => [
        operator,
        new Map(definitions.map(item => [item.code, item])),
    ])
)

export const normalizeRouteTypes = (rawType, operator = 'kmb') => {
    const aliases = OPERATOR_TYPE_ALIASES[operator] ?? {}
    const candidates = Array.isArray(rawType)
        ? rawType
        : (typeof rawType === 'string' ? [rawType] : [])
    const normalized = []
    const seen = new Set()

    candidates.forEach(entry => {
        if (typeof entry !== 'string') return
        const trimmed = entry.trim().toUpperCase()
        if (!trimmed) return
        const code = Object.hasOwn(aliases, trimmed) ? aliases[trimmed] : trimmed
        if (!seen.has(code)) {
            seen.add(code)
            normalized.push(code)
        }
    })

    return normalized
}

export const getRouteTypeMeta = (operator = 'kmb', code = '') => {
    const normalizedCode = String(code ?? '').trim().toUpperCase()
    const known = routeTypeLookupByOperator[operator]?.get(normalizedCode)
    if (known) return known
    return {
        code: normalizedCode,
        en: normalizedCode,
        zh: normalizedCode,
        dotColor: '#94a3b8',
        row: 3,
    }
}

export const getRouteTypeLabel = (operator = 'kmb', code = '', language = 'zh') => {
    const meta = getRouteTypeMeta(operator, code)
    return language === 'en' ? meta.en : meta.zh
}

export const getAvailableRouteTypes = (routes = [], operator = 'kmb') => {
    const presentCodes = new Set()
    routes.forEach(route => {
        const types = Array.isArray(route?.type) ? route.type : []
        types.forEach(code => {
            if (typeof code === 'string' && code) {
                presentCodes.add(code)
            }
        })
    })

    if (presentCodes.size === 0) return []

    const definitions = ROUTE_TYPE_DEFINITIONS[operator] ?? []
    const ordered = []
    const seen = new Set()

    definitions.forEach(item => {
        if (presentCodes.has(item.code)) {
            ordered.push(item)
            seen.add(item.code)
        }
    })

    presentCodes.forEach(code => {
        if (!seen.has(code)) {
            ordered.push(getRouteTypeMeta(operator, code))
        }
    })

    return ordered
}

const STANDALONE_ROUTE_TYPES = new Set(['REG'])

const COMPATIBLE_SECONDARY_ROW_PAIRS = [
    new Set(['AIR', 'AOVN']),
]

const areSecondaryRowTypesCompatible = (first, second) =>
    COMPATIBLE_SECONDARY_ROW_PAIRS.some(pair => pair.has(first) && pair.has(second))

export const toggleRouteTypeSelection = (currentTypes = [], code = null, operator = 'kmb') => {
    if (!code) return []
    const normalizedCode = String(code).trim().toUpperCase()
    if (!normalizedCode) return []

    const current = Array.isArray(currentTypes) ? currentTypes : []
    if (current.includes(normalizedCode)) {
        return current.filter(item => item !== normalizedCode)
    }

    if (STANDALONE_ROUTE_TYPES.has(normalizedCode)) {
        return [normalizedCode]
    }

    const exclusiveGroup = EXCLUSIVE_ROUTE_TYPE_GROUPS.find(group => group.includes(normalizedCode))
    const selectedRow = getRouteTypeMeta(operator, normalizedCode).row

    const next = current.filter(item => {
        if (STANDALONE_ROUTE_TYPES.has(item)) return false
        if (exclusiveGroup?.includes(item)) return false
        if (selectedRow >= 2) {
            const itemRow = getRouteTypeMeta(operator, item).row
            if (itemRow >= 2 && !areSecondaryRowTypesCompatible(item, normalizedCode)) {
                return false
            }
        }
        return true
    })

    return [...next, normalizedCode]
}

export const groupRouteTypesByRow = (types = []) => {
    const rowBuckets = new Map([
        [1, []],
        [2, []],
        [3, []],
    ])

    types.forEach(item => {
        const rowNumber = rowBuckets.has(item?.row) ? item.row : 3
        rowBuckets.get(rowNumber).push(item)
    })

    return [1, 2, 3]
        .map(rowNumber => ({ row: rowNumber, items: rowBuckets.get(rowNumber) }))
        .filter(bucket => bucket.row === 1 || bucket.items.length > 0)
}
