import test from 'node:test'
import assert from 'node:assert/strict'
import { matchCsdiRouteFeature } from './routeMapPath.js'

const makeFeature = (routeId, routeSeq, coords, extraProps = {}) => ({
    type: 'Feature',
    properties: {
        ROUTE_ID: routeId,
        ROUTE_SEQ: routeSeq,
        COMPANY_CODE: 'KMB',
        ...extraProps,
    },
    geometry: {
        type: 'LineString',
        coordinates: coords,
    },
})

test('matchCsdiRouteFeature selects the special departure polyline sharing the same start and end stops', () => {
    const normalFeature = makeFeature(1419, 1, [
        [114.260, 22.316],
        [114.250, 22.322],
        [114.240, 22.318],
        [114.180, 22.300],
    ])
    const specialFeature = makeFeature(8248, 1, [
        [114.260, 22.316],
        [114.250, 22.305],
        [114.230, 22.304],
        [114.180, 22.300],
    ])

    const specialStops = [
        { lat: 22.316, long: 114.260 },
        { lat: 22.305, long: 114.250 },
        { lat: 22.304, long: 114.230 },
        { lat: 22.300, long: 114.180 },
    ]

    const matched = matchCsdiRouteFeature([normalFeature, specialFeature], {
        operator: 'kmb',
        routeDetail: { route: '98D', bound: 'O', service_type: '2' },
        stops: specialStops,
    })

    assert.equal(matched?.properties?.ROUTE_ID, 8248)
})

test('matchCsdiRouteFeature prefers the special ROUTE_ID when normal and special polylines cover the same stops', () => {
    const outboundNormal = makeFeature(1114, 1, [
        [114.025, 22.448],
        [114.120, 22.380],
        [114.221, 22.307],
    ])
    const inboundNormal = makeFeature(1114, 2, [
        [114.221, 22.307],
        [114.120, 22.380],
        [114.025, 22.448],
    ])
    const inboundSpecial = makeFeature(1000260, 1, [
        [114.221, 22.307],
        [114.120, 22.380],
        [114.025, 22.448],
    ])

    const stops = [
        { lat: 22.307, long: 114.221 },
        { lat: 22.380, long: 114.120 },
        { lat: 22.448, long: 114.025 },
    ]

    const matchedSpecial = matchCsdiRouteFeature([outboundNormal, inboundNormal, inboundSpecial], {
        operator: 'kmb',
        routeDetail: { route: '268C', bound: 'I', service_type: '4' },
        stops,
    })
    const matchedNormal = matchCsdiRouteFeature([outboundNormal, inboundNormal, inboundSpecial], {
        operator: 'kmb',
        routeDetail: { route: '268C', bound: 'I', service_type: '1' },
        stops,
    })

    assert.equal(matchedSpecial?.properties?.ROUTE_ID, 1000260)
    assert.equal(matchedNormal?.properties?.ROUTE_ID, 1114)
})

test('matchCsdiRouteFeature returns null when a special departure has no matching CSDI polyline so OSRM fallback can run', () => {
    const normalFeature = makeFeature(1239, 1, [
        [113.975, 22.391],
        [114.060, 22.365],
        [114.165, 22.317],
    ], {
        ST_STOP_NAMEC: '屯門市中心總站',
        ED_STOP_NAMEC: '旺角(柏景灣)總站',
    })

    const specialStops = [
        { lat: 22.365, long: 114.020 },
        { lat: 22.350, long: 114.090 },
        { lat: 22.317, long: 114.165 },
    ]

    const matched = matchCsdiRouteFeature([normalFeature], {
        operator: 'kmb',
        routeDetail: {
            route: '52X',
            bound: 'O',
            service_type: '2',
            orig_tc: '屯門公路轉車站',
            dest_tc: '旺角(柏景灣)',
        },
        stops: specialStops,
    })

    assert.equal(matched, null)
})

test('matchCsdiRouteFeature keeps name-similarity matching when stops have no coordinates', () => {
    const ctbOutbound = makeFeature(9001, 1, [
        [114.158, 22.281],
        [114.190, 22.279],
    ], {
        COMPANY_CODE: 'CTB',
        ST_STOP_NAMEC: '中環',
        ED_STOP_NAMEC: '北角',
    })
    const ctbInbound = makeFeature(9001, 2, [
        [114.190, 22.279],
        [114.158, 22.281],
    ], {
        COMPANY_CODE: 'CTB',
        ST_STOP_NAMEC: '北角',
        ED_STOP_NAMEC: '中環',
    })

    const matched = matchCsdiRouteFeature([ctbOutbound, ctbInbound], {
        operator: 'ctb',
        routeDetail: { route: '10', bound: 'I', orig_tc: '北角', dest_tc: '中環' },
        stops: [],
    })

    assert.equal(matched?.properties?.ROUTE_SEQ, 2)
})
