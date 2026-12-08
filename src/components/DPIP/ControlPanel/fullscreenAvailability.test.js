import test from 'node:test'
import assert from 'node:assert/strict'
import { getFullscreenAvailability, isLandscapeViewport } from './fullscreenAvailability.js'

const messages = {
    unsupported: 'Fullscreen unsupported',
    landscapeOnly: 'Landscape required',
    wideDisabled: 'Wide mode disabled',
    routeRequired: 'Select a route first',
}

test('isLandscapeViewport returns true only when width is strictly greater than height', () => {
    assert.equal(isLandscapeViewport(1280, 720), true)
    assert.equal(isLandscapeViewport(844, 390), true)
    assert.equal(isLandscapeViewport(501, 500), true)

    assert.equal(isLandscapeViewport(500, 500), false)
    assert.equal(isLandscapeViewport(390, 844), false)
    assert.equal(isLandscapeViewport(0, 0), false)
    assert.equal(isLandscapeViewport(Number.NaN, 500), false)
})

test('getFullscreenAvailability enables main and auxiliary monitors in landscape when route is selected', () => {
    const result = getFullscreenAvailability({
        supportsFullscreen: true,
        isLandscape: true,
        isRouteSelected: true,
        isMainMonitorWide: false,
        messages,
    })

    assert.deepEqual(result.main, {
        disabled: false,
        reason: undefined,
        supportingText: undefined,
    })
    assert.deepEqual(result.auxiliary, {
        disabled: false,
        reason: undefined,
        supportingText: undefined,
    })
})

test('getFullscreenAvailability disables both monitors when viewport is not landscape', () => {
    const result = getFullscreenAvailability({
        supportsFullscreen: true,
        isLandscape: false,
        isRouteSelected: true,
        isMainMonitorWide: false,
        messages,
    })

    assert.deepEqual(result.main, {
        disabled: true,
        reason: messages.landscapeOnly,
        supportingText: messages.landscapeOnly,
    })
    assert.deepEqual(result.auxiliary, {
        disabled: true,
        reason: messages.landscapeOnly,
        supportingText: messages.landscapeOnly,
    })
})

test('getFullscreenAvailability preserves precedence across browser support, landscape, wide mode, and route selection', () => {
    const unsupported = getFullscreenAvailability({
        supportsFullscreen: false,
        isLandscape: false,
        isRouteSelected: false,
        isMainMonitorWide: true,
        messages,
    })
    assert.equal(unsupported.main.reason, messages.unsupported)
    assert.equal(unsupported.auxiliary.reason, messages.unsupported)

    const portraitOverWide = getFullscreenAvailability({
        supportsFullscreen: true,
        isLandscape: false,
        isRouteSelected: false,
        isMainMonitorWide: true,
        messages,
    })
    assert.equal(portraitOverWide.main.reason, messages.landscapeOnly)
    assert.equal(portraitOverWide.auxiliary.reason, messages.landscapeOnly)

    const wideInLandscape = getFullscreenAvailability({
        supportsFullscreen: true,
        isLandscape: true,
        isRouteSelected: true,
        isMainMonitorWide: true,
        messages,
    })
    assert.deepEqual(wideInLandscape.main, {
        disabled: true,
        reason: messages.wideDisabled,
        supportingText: messages.wideDisabled,
    })
    assert.equal(wideInLandscape.auxiliary.disabled, false)

    const noRouteInLandscape = getFullscreenAvailability({
        supportsFullscreen: true,
        isLandscape: true,
        isRouteSelected: false,
        isMainMonitorWide: false,
        messages,
    })
    assert.equal(noRouteInLandscape.main.reason, messages.routeRequired)
    assert.equal(noRouteInLandscape.auxiliary.reason, messages.routeRequired)
})
