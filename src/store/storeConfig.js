export const routeStoreConfig = {
    routeKeySeparator: '-',
    routeDataUrl: 'https://raw.githubusercontent.com/silverfankw/hk-bus-route-stop/refs/heads/main/route_stop.json',
    routeDataSources: [
        'https://silverfankw.github.io/hk-bus-route-stop/route_stop.json',
        'https://raw.githubusercontent.com/silverfankw/hk-bus-route-stop/refs/heads/main/route_stop.json',
    ],
    defaultOperator: 'kmb',
    routeSelectionDefaults: {
        routeDetail: {},
        currentStopIndex: 0,
        lastStopIndex: 0,
        isUserSelectedRoute: false,
        routeHasTwoBound: false,
        isLoading: false,
        loadingError: null,
    },
    userPreferenceDefaults: {
        stopPressed: false,
        driverInfo: { nameZh: '九巴仔', nameEn: 'KMB Boy', staffNo: '1933' },
        customizeDriverInfoToggle: false,
        showMindDoorNotice: false,
        showHandrailNotice: false,
        uiMode: 'night',
        language: 'zh',
    },
    routeDefaults: {
        routes: [],
        ctbRoutes: [],
        routesByKey: {},
        stopsByOperator: { kmb: [], ctb: [] },
        welcomeStops: {},
        customRoutes: { kmb: [], ctb: [] },
        isLoading: false,
        error: null,
        isLoaded: false,
        dataStatus: null,
    },
    boundValues: ['I', 'O'],
    uiModes: {
        light: 'light',
        night: 'night',
    },
    languages: {
        zh: 'zh',
        en: 'en',
    },
}

export const getRouteOperator = route => route?.operator ?? routeStoreConfig.defaultOperator

export const buildRouteKey = (routeDetail) => {
    const { route, bound, service_type, customId } = routeDetail
    const separator = routeStoreConfig.routeKeySeparator
    return [getRouteOperator(routeDetail), route, bound, service_type, customId].filter(Boolean).join(separator)
}

export const buildRouteSelectionKey = (routeDetail) => {
    if (!routeDetail) return ''
    return buildRouteKey(routeDetail)
}

export const normalizeValue = (value) => (value == null ? '' : String(value))
