import { createSelector, createSlice } from '@reduxjs/toolkit'
import { compareRouteNumbers } from '@utils'
import { extractOperatorStops, normalizeRouteData } from '../utils/routeData/routeDataAdapters.js'
import { loadRouteDataset } from '../utils/routeData/routeDataLoader.js'
import {
    loadStoredCustomRoutes,
    resolveCustomRouteWelcomeStop,
    saveStoredCustomRoutes,
} from '../utils/customRoute/customRoute.js'

import { routeStoreConfig, buildRouteKey } from './storeConfig'

let routesLoadPromise = null

const storedCustomRoutes = loadStoredCustomRoutes()

const buildRoutesByKey = routes => {
    const routesByKey = Object.create(null)
    routes.forEach(route => {
        routesByKey[buildRouteKey(route)] = route
    })
    return routesByKey
}

const mergeOfficialAndCustomRoutes = (officialRoutes, customRoutes, welcomeStops) => {
    if (!customRoutes.length) {
        return officialRoutes
    }
    const hydratedCustom = customRoutes.map(route =>
        route.operator === 'kmb' && !route.firstStopWelcome
            ? { ...route, firstStopWelcome: resolveCustomRouteWelcomeStop(route.route, welcomeStops) }
            : route
    )
    return [...hydratedCustom, ...officialRoutes].sort(compareRouteNumbers)
}

const initialState = {
    ...routeStoreConfig.routeDefaults,
    customRoutes: storedCustomRoutes,
    routes: [...storedCustomRoutes.kmb].sort(compareRouteNumbers),
    ctbRoutes: [...storedCustomRoutes.ctb].sort(compareRouteNumbers),
    routesByKey: buildRoutesByKey(storedCustomRoutes.kmb),
}

const normalizeRoutes = rawData => {
    const officialKmb = normalizeRouteData(rawData).sort(compareRouteNumbers)
    const officialCtb = normalizeRouteData(rawData, 'ctb').sort(compareRouteNumbers)
    const { stops: kmbStops, welcomeStops } = extractOperatorStops(rawData, 'kmb')
    const { stops: ctbStops } = extractOperatorStops(rawData, 'ctb')

    return {
        officialKmb,
        officialCtb,
        stopsByOperator: { kmb: kmbStops, ctb: ctbStops },
        welcomeStops,
    }
}

const selectRouteState = state => state.route

export const selectRoutes = createSelector(
    [selectRouteState],
    routeState => routeState.routes
)

export const selectRoutesByKey = createSelector(
    [selectRouteState],
    routeState => routeState.routesByKey
)

export const selectRouteByKey = routeKey => createSelector(
    [selectRoutesByKey],
    routesByKey => routesByKey[routeKey] ?? null
)

export const getRoutesThunk = ({ force = false } = {}) => async (dispatch, getState) => {
    if (routesLoadPromise) {
        return routesLoadPromise
    }
    if (getState().route.isLoaded && !force) return

    dispatch(setLoading(true))
    dispatch(setError(null))

    routesLoadPromise = (async () => {
        try {
            return await loadRouteDataset({
                sources: routeStoreConfig.routeDataSources,
                snapshotUrl: `${import.meta.env.BASE_URL}data/route-stop-snapshot.json`,
                normalize: normalizeRoutes,
                force,
                publish: (routes, status) => {
                    dispatch(setRoutes(routes))
                    dispatch(setDataStatus(status))
                    dispatch(setLoading(false))
                },
            })
        }
        catch (error) {
            console.error('Error fetching centralized route data:', error)
            dispatch(setError(error.message))
            throw error
        }
        finally {
            dispatch(setLoading(false))
            routesLoadPromise = null
        }
    })()

    return routesLoadPromise
}

const routeSlice = createSlice({
    name: 'route',
    initialState,
    reducers: {
        setRoutes: (state, action) => {
            const { officialKmb, officialCtb, stopsByOperator, welcomeStops } = action.payload
            state.welcomeStops = welcomeStops ?? {}
            state.stopsByOperator = stopsByOperator ?? { kmb: [], ctb: [] }
            state.customRoutes = {
                kmb: state.customRoutes.kmb.map(route => ({
                    ...route,
                    firstStopWelcome: resolveCustomRouteWelcomeStop(route.route, state.welcomeStops),
                })),
                ctb: state.customRoutes.ctb,
            }
            state.routes = mergeOfficialAndCustomRoutes(officialKmb, state.customRoutes.kmb, state.welcomeStops)
            state.ctbRoutes = mergeOfficialAndCustomRoutes(officialCtb, state.customRoutes.ctb, state.welcomeStops)
            state.routesByKey = buildRoutesByKey(state.routes)
            state.isLoaded = true
        },
        upsertCustomRoute: (state, action) => {
            const customRoute = action.payload
            const operator = customRoute.operator === 'ctb' ? 'ctb' : 'kmb'
            const hydratedRoute = operator === 'kmb'
                ? {
                    ...customRoute,
                    firstStopWelcome: customRoute.firstStopWelcome ?? resolveCustomRouteWelcomeStop(customRoute.route, state.welcomeStops),
                }
                : customRoute
            const nextOperatorCustom = [
                hydratedRoute,
                ...state.customRoutes[operator].filter(item => item.customId !== hydratedRoute.customId),
            ]
            state.customRoutes[operator] = nextOperatorCustom
            if (operator === 'kmb') {
                const officialKmb = state.routes.filter(route => !route.isCustom)
                state.routes = mergeOfficialAndCustomRoutes(officialKmb, nextOperatorCustom, state.welcomeStops)
                state.routesByKey = buildRoutesByKey(state.routes)
            } else {
                const officialCtb = state.ctbRoutes.filter(route => !route.isCustom)
                state.ctbRoutes = mergeOfficialAndCustomRoutes(officialCtb, nextOperatorCustom, state.welcomeStops)
            }
            saveStoredCustomRoutes(state.customRoutes)
        },
        deleteCustomRoute: (state, action) => {
            const { operator: rawOperator, customId } = action.payload
            const operator = rawOperator === 'ctb' ? 'ctb' : 'kmb'
            const nextOperatorCustom = state.customRoutes[operator].filter(item => item.customId !== customId)
            state.customRoutes[operator] = nextOperatorCustom
            if (operator === 'kmb') {
                const officialKmb = state.routes.filter(route => !route.isCustom)
                state.routes = mergeOfficialAndCustomRoutes(officialKmb, nextOperatorCustom, state.welcomeStops)
                state.routesByKey = buildRoutesByKey(state.routes)
            } else {
                const officialCtb = state.ctbRoutes.filter(route => !route.isCustom)
                state.ctbRoutes = mergeOfficialAndCustomRoutes(officialCtb, nextOperatorCustom, state.welcomeStops)
            }
            saveStoredCustomRoutes(state.customRoutes)
        },
        setRouteSpecialRemark: (state, action) => {
            const { specialRemark } = action.payload
            const routeKey = buildRouteKey(action.payload)
            const targetRoute = state.routesByKey[routeKey] ?? state.routes.find(
                routeItem => buildRouteKey(routeItem) === routeKey
            )

            if (!targetRoute || targetRoute.specialRemark === specialRemark) {
                return
            }

            targetRoute.specialRemark = specialRemark
            state.routesByKey[routeKey] = targetRoute
        },
        setLoading: (state, action) => {
            state.isLoading = action.payload
        },
        setError: (state, action) => {
            state.error = action.payload
        },
        setDataStatus: (state, action) => {
            state.dataStatus = action.payload
        },
    }
})

export const {
    setRoutes,
    upsertCustomRoute,
    deleteCustomRoute,
    setRouteSpecialRemark,
    setLoading,
    setError,
    setDataStatus,
} = routeSlice.actions
export default routeSlice.reducer
