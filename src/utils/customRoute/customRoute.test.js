import test from 'node:test'
import assert from 'node:assert/strict'
import { filterStops, hydrateStopCoordinates } from './customRoute.js'
import { parseRouteNumber } from '../routeData/routeUtilityConfig.js'

test('filterStops ranks prefix matches ahead of substring matches and reuses WeakMap index across queries', () => {
    const stops = [
        { id: '1', zh: '觀塘轉車站', en: 'KWUN TONG BBI' },
        { id: '2', zh: '大欖隧道轉車站', en: 'TAI LAM TUNNEL BBI' },
        { id: '3', zh: '轉車站廣場', en: 'BBI PLAZA' },
    ]

    assert.deepEqual(filterStops(stops, 'bbi').map(s => s.id), ['3', '1', '2'])
    assert.deepEqual(filterStops(stops, '大欖').map(s => s.id), ['2'])
    assert.equal(filterStops(stops, '   '), stops)
})

test('hydrateStopCoordinates resolves coordinates via O(1) ID lookup and falls back to name matching', () => {
    const operatorStops = [
        { id: 'S1', zh: '眾安街', en: 'CHUNG ON STREET', lat: 22.371, long: 114.116 },
        { id: 'S2', zh: '元點', en: 'YOHO MIX', directionCode: 'S', lat: 22.445, long: 114.035 },
    ]

    assert.deepEqual(
        hydrateStopCoordinates({ id: 'S1', zh: '眾安街', en: 'CHUNG ON STREET' }, operatorStops),
        { id: 'S1', zh: '眾安街', en: 'CHUNG ON STREET', lat: 22.371, long: 114.116 }
    )
    assert.deepEqual(
        hydrateStopCoordinates({ id: 'UNKNOWN', zh: '元點', en: 'yoho mix', directionCode: 'S' }, operatorStops),
        { id: 'UNKNOWN', zh: '元點', en: 'yoho mix', directionCode: 'S', lat: 22.445, long: 114.035 }
    )
})

test('parseRouteNumber caches and parses prefixed, suffixed, and special route codes accurately', () => {
    assert.deepEqual(parseRouteNumber('268C'), { prefix: '', base: 268, suffix: 'C' })
    assert.deepEqual(parseRouteNumber('NA33'), { prefix: 'NA', base: 33, suffix: '' })
    assert.equal(parseRouteNumber('268C'), parseRouteNumber('268C'))
})
