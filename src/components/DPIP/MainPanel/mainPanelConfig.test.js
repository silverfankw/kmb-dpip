import test from 'node:test'
import assert from 'node:assert/strict'
import {
    MOBILE_DESTINATION_EN_MAX_HEIGHT_RATIO,
    MOBILE_FIRST_STOP_DESTINATION_EN_MAX_HEIGHT_RATIO,
    getMobileInlineDestinationMaxSize,
} from './mainPanelConfig.js'

test('getMobileInlineDestinationMaxSize keeps full destination height for Chinese inline headings', () => {
    assert.equal(getMobileInlineDestinationMaxSize(1, false, 33.65, 34.16), 33.65)
    assert.equal(getMobileInlineDestinationMaxSize(1, true, 29.71, 34.16), 29.71)
})

test('getMobileInlineDestinationMaxSize caps short English inline headings for first stop and non-first stop', () => {
    const nonFirstStopMax = getMobileInlineDestinationMaxSize(2, false, 33.65, 34.16)
    const firstStopMax = getMobileInlineDestinationMaxSize(2, true, 29.71, 34.16)

    assert.equal(nonFirstStopMax, 34.16 * MOBILE_DESTINATION_EN_MAX_HEIGHT_RATIO)
    assert.equal(firstStopMax, 34.16 * MOBILE_FIRST_STOP_DESTINATION_EN_MAX_HEIGHT_RATIO)
    assert.ok(nonFirstStopMax < 33.65)
    assert.ok(firstStopMax < 29.71)
})

test('getMobileInlineDestinationMaxSize never exceeds available destination height', () => {
    assert.equal(getMobileInlineDestinationMaxSize(2, true, 10, 30), 10)
    assert.equal(getMobileInlineDestinationMaxSize(2, false, 10, 30), 10)
})
