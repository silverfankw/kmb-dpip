import test from 'node:test'
import assert from 'node:assert/strict'
import {
    createCustomRoute,
    filterStops,
    normalizeCustomRouteNumber,
    validateCustomRouteNumber,
} from './customRoute.js'
import { extractOperatorStops } from './routeDataAdapters.js'

test('validateCustomRouteNumber accepts valid 1-3 digit routes up to 4 chars with optional prefix (A-Z, NA, NB) and/or suffix', () => {
    const validCases = [
        ['1', '1'],
        ['42', '42'],
        ['234', '234'],
        ['E32', 'E32'],
        ['NA33', 'NA33'],
        ['NB1', 'NB1'],
        ['234S', '234S'],
        ['X42D', 'X42D'],
        ['na42', 'NA42'],
        [' nb9 ', 'NB9'],
        ['x1a', 'X1A'],
    ]

    for (const [input, expected] of validCases) {
        const result = validateCustomRouteNumber(input)
        assert.equal(result.valid, true, `expected ${input} to be valid`)
        assert.equal(result.normalized, expected)
        assert.equal(result.errorCode, null)
    }
})

test('validateCustomRouteNumber rejects empty, >4 char, >3 digit, leading-zero, or unsupported prefix/suffix inputs', () => {
    const invalidCases = [
        ['', 'empty'],
        ['   ', 'empty'],
        ['0', 'invalid_format'],
        ['01', 'invalid_format'],
        ['1234', 'invalid_format'],
        ['X1234', 'invalid_format'],
        ['X123D', 'invalid_format'],
        ['NA42A', 'invalid_format'],
        ['NB999', 'invalid_format'],
        ['AB12', 'invalid_format'],
        ['NC12', 'invalid_format'],
        ['NAA12', 'invalid_format'],
        ['234SS', 'invalid_format'],
        ['X', 'invalid_format'],
        ['NA', 'invalid_format'],
        ['12-A', 'invalid_format'],
    ]

    for (const [input, expectedCode] of invalidCases) {
        const result = validateCustomRouteNumber(input)
        assert.equal(result.valid, false, `expected ${input} to be invalid`)
        assert.equal(result.errorCode, expectedCode)
    }
    assert.equal(normalizeCustomRouteNumber(' x 42 d '), 'X42D')
})

test('extractOperatorStops excludes NOTE entries and deduplicates identical stop names', () => {
    const sampleData = {
        stops: {
            kmb: {
                NOTESTARTKMB01: { stop_name_zh: '歡迎乘搭九巴', stop_name_en: 'WELCOME ABOARD KMB' },
                NOTESTARTLWB01: { stop_name_zh: '歡迎乘搭龍運', stop_name_en: 'WELCOME ABOARD LWB' },
                NOTEHK1008: { stop_name_zh: '旺角女人街貨品目不暇給', stop_name_en: 'MONG KOK LADIES MARKET' },
                S001: { stop_name_zh: '尖沙咀碼頭', stop_name_en: 'STAR FERRY' },
                S002: { stop_name_zh: '尖沙咀碼頭', stop_name_en: 'STAR FERRY' },
                S003: { stop_name_zh: '旺角站', stop_name_en: 'MONG KOK STATION', stop_name_wrap_en: 'MONG KOK|STATION' },
            },
        },
    }

    const { stops, welcomeStops } = extractOperatorStops(sampleData, 'kmb')
    assert.equal(stops.length, 2)
    assert.ok(stops.every(stop => !stop.id.startsWith('NOTE')))
    assert.equal(welcomeStops.NOTESTARTKMB01.zh, '歡迎乘搭九巴')
    assert.equal(welcomeStops.NOTESTARTLWB01.zh, '歡迎乘搭龍運')
})

test('filterStops searches Chinese and English names only (not ID) with prefix matches ranked first', () => {
    const stops = [
        { id: 'MK01', zh: '旺角奶路臣街', en: 'NELSON STREET MONG KOK' },
        { id: 'MK02', zh: '旺角站', en: 'MONG KOK STATION' },
        { id: 'TST01', zh: '尖沙咀碼頭', en: 'STAR FERRY' },
    ]

    const enMatches = filterStops(stops, 'mong kok')
    assert.deepEqual(enMatches.map(s => s.id), ['MK02', 'MK01'])

    const zhMatches = filterStops(stops, '尖沙咀')
    assert.deepEqual(zhMatches.map(s => s.id), ['TST01'])

    assert.deepEqual(filterStops(stops, 'mk01'), [])

    assert.equal(filterStops(stops, '').length, 3)
})

test('createCustomRoute builds normalized KMB and CTB custom routes', () => {
    const stops = [
        { id: 'S1', zh: '竹園邨', en: 'CHUK YUEN ESTATE' },
        { id: 'S2', zh: '尖沙咀碼頭', en: 'STAR FERRY' },
    ]
    const welcomeStops = {
        NOTESTARTKMB01: { id: 'NOTESTARTKMB01', zh: '歡迎乘搭九巴', en: 'WELCOME ABOARD KMB' },
        NOTESTARTLWB01: { id: 'NOTESTARTLWB01', zh: '歡迎乘搭龍運', en: 'WELCOME ABOARD LWB' },
    }

    const kmbRoute = createCustomRoute({
        operator: 'kmb',
        routeNumber: 'x42d',
        stops,
        welcomeStops,
        customId: 'custom-1',
    })
    assert.equal(kmbRoute.route, 'X42D')
    assert.equal(kmbRoute.orig_tc, '竹園邨')
    assert.equal(kmbRoute.dest_tc, '尖沙咀碼頭')
    assert.equal(kmbRoute.isCustom, true)
    assert.equal(kmbRoute.customId, 'custom-1')
    assert.equal(kmbRoute.firstStopWelcome.id, 'NOTESTARTKMB01')

    const lwbRoute = createCustomRoute({
        operator: 'kmb',
        routeNumber: 'NA33',
        stops,
        welcomeStops,
    })
    assert.equal(lwbRoute.firstStopWelcome.id, 'NOTESTARTLWB01')

    const ctbRoute = createCustomRoute({
        operator: 'ctb',
        routeNumber: '234S',
        stops,
    })
    assert.equal(ctbRoute.operator, 'ctb')
    assert.equal(ctbRoute.route, '234S')
    assert.equal(ctbRoute.service_type, '')
    assert.equal(ctbRoute.firstStopWelcome, undefined)

    assert.throws(
        () => createCustomRoute({ operator: 'kmb', routeNumber: '234S', stops: [stops[0]], welcomeStops }),
        /At least 2 stops/
    )
    assert.throws(
        () => createCustomRoute({ operator: 'kmb', routeNumber: '234S', stops: [], welcomeStops }),
        /At least 2 stops/
    )
})
