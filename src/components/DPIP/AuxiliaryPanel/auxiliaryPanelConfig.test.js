import test from 'node:test'
import assert from 'node:assert/strict'
import {
    getCurrentStopEnglishMeasurementStyle,
    getStopNameStyle,
    hasMaximumCurrentChineseFont,
} from './auxiliaryPanelConfig.js'

// Verified reference cases for CurrentStopNameDisplay English wrapping
// (with .aux-current-stop__english--wrapped fixed at 72% width).
const REFERENCE_CASES = [
    {
        route: '6 (Lai Chi Kok bound)',
        stopZh: '尖沙咀警署',
        stopEn: 'TSIM SHA TSUI POLICE STATION',
        expectedCompact: true,
        expectedMeasureFontSize: '6.4cqw',
        expectedWillWrap: false,
    },
    {
        route: 'KMB reference',
        stopZh: '黃大仙警署',
        stopEn: 'WONG TAI SIN POLICE STATION',
        expectedCompact: true,
        expectedMeasureFontSize: '6.4cqw',
        expectedWillWrap: false,
    },
    {
        route: '41A (Tsing Yi BBI Cheung On B/T bound)',
        stopZh: '楓樹窩體育館',
        stopEn: 'FUNG SHUE WO SPORTS CENTRE',
        expectedCompact: false,
        expectedMeasureFontSize: '6.95cqw',
        expectedWillWrap: true,
    },
    {
        route: '6 / 41A',
        stopZh: '尖沙咀轉車站中間道',
        stopEn: 'TSIM SHA TSUI BBI MIDDLE ROAD',
        expectedCompact: false,
        expectedMeasureFontSize: '6.95cqw',
        expectedWillWrap: true,
    },
]

test('getCurrentStopEnglishMeasurementStyle uses compact-aware measurement thresholds for reference stops', () => {
    for (const ref of REFERENCE_CASES) {
        const isCompact = hasMaximumCurrentChineseFont(ref.stopZh)
        assert.equal(isCompact, ref.expectedCompact, `${ref.route}: ${ref.stopEn} compact state`)

        const measurementStyle = getCurrentStopEnglishMeasurementStyle(ref.stopEn, isCompact)
        assert.equal(
            measurementStyle.fontSize,
            ref.expectedMeasureFontSize,
            `${ref.route}: ${ref.stopEn} measurement font size`
        )
    }
})

test('getStopNameStyle returns expected English font sizes for wrapped vs single-line reference stops', () => {
    assert.deepEqual(
        getStopNameStyle('TSIM SHA TSUI POLICE STATION', 'en', false, true),
        { fontSize: '4.6cqw' }
    )
    assert.deepEqual(
        getStopNameStyle('FUNG SHUE WO SPORTS CENTRE', 'en', true, false),
        { fontSize: '5cqw' }
    )
    assert.deepEqual(
        getCurrentStopEnglishMeasurementStyle('', false),
        {}
    )
})
