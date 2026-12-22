export const COMPARTMENT_VIEWPOINTS = ['lower-front', 'upper-deck']

export const COMPARTMENT_VARIANTS = [...COMPARTMENT_VIEWPOINTS, 'off']

export const DEFAULT_COMPARTMENT_VARIANT = 'lower-front'

export const COMPARTMENT_STORAGE_KEY = 'kmb-3d-compartment-variant'

const LEGACY_COMPARTMENT_MAP = {
    'upper-yellow': 'upper-deck',
    'upper-grey': 'upper-deck',
    'lower-deck': 'lower-front',
    'lower-mid-rear': 'upper-deck',
}

export const CABIN_DIMENSIONS = {
    halfWidth: 1.24,
    safeMountHalfWidth: 1.06,
    floorY: -1.1,
    ceilingY: 1.08,
    upperFloorY: -1.04,
    upperCeilingY: 0.98,
    frontBulkheadZ: -6.8,
    upperFrontBulkheadZ: -5.75,
    rearZ: 3.8,
    upperRearZ: 2.0,
}

/**
 * First-person camera viewpoints for the Hong Kong KMB Red Bus Dennis Enviro500 MMC (ATENU):
 *  - 'lower-front': Lower Deck Front center aisle facing forward (-Z)
 *  - 'upper-deck':  Upper Deck center aisle facing forward (-Z) (VK 7596 reference)
 */
export const CAMERA_VIEWPOINTS = {
    'lower-front': {
        id: 'lower-front',
        deck: 'lower',
        cameraX: -0.02,
        cameraZ: -2.05,
        baseCamY: 0.06,
        basePitch: 0.03, // Fronter aisle perspective looking past the route screen straight into the front bay
    },
    'upper-deck': {
        id: 'upper-deck',
        deck: 'upper',
        cameraX: 0,
        cameraZ: 0.96,
        baseCamY: 0.28,
        basePitch: 0.03,
    },
}

export const CAMERA_PAN_LIMITS = {
    maxYawRad: 0.48, // ~27.5 degrees left or right
    maxPitchRad: 0.18, // ~10.3 degrees up or down
    dragSensitivity: 0.0032,
    pitchSensitivity: 0.0024,
}

export const CAMERA_ZOOM_LIMITS = {
    minZoom: 1,
    maxZoom: 1.5,
    wheelSensitivity: 0.0008,
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

export const clampCameraYaw = (yaw) =>
    Number.isFinite(yaw) ? clamp(yaw, -CAMERA_PAN_LIMITS.maxYawRad, CAMERA_PAN_LIMITS.maxYawRad) : 0

export const clampCameraPitch = (pitch) =>
    Number.isFinite(pitch) ? clamp(pitch, -CAMERA_PAN_LIMITS.maxPitchRad, CAMERA_PAN_LIMITS.maxPitchRad) : 0

export const clampCameraZoom = (zoom) =>
    Number.isFinite(zoom)
        ? clamp(zoom, CAMERA_ZOOM_LIMITS.minZoom, CAMERA_ZOOM_LIMITS.maxZoom)
        : CAMERA_ZOOM_LIMITS.minZoom

export const computePinchZoom = (startZoom, startDistance, currentDistance) => {
    if (
        !Number.isFinite(startZoom) ||
        !Number.isFinite(startDistance) ||
        !Number.isFinite(currentDistance) ||
        startDistance <= 0 ||
        currentDistance <= 0
    ) {
        return clampCameraZoom(startZoom)
    }
    return clampCameraZoom(startZoom * (currentDistance / startDistance))
}

export const isValidCompartmentVariant = (value) =>
    COMPARTMENT_VARIANTS.includes(value)

export const isCompartmentViewpoint = (value) =>
    COMPARTMENT_VIEWPOINTS.includes(value)

export const getCameraViewpointConfig = (variant) =>
    CAMERA_VIEWPOINTS[variant] ?? CAMERA_VIEWPOINTS[DEFAULT_COMPARTMENT_VARIANT]

export const normalizeCompartmentVariant = (value) => {
    if (isValidCompartmentVariant(value)) return value
    if (value in LEGACY_COMPARTMENT_MAP) return LEGACY_COMPARTMENT_MAP[value]
    return DEFAULT_COMPARTMENT_VARIANT
}

export const readStoredCompartmentVariant = () => {
    if (typeof window === 'undefined') return DEFAULT_COMPARTMENT_VARIANT
    try {
        const stored = window.localStorage.getItem(COMPARTMENT_STORAGE_KEY)
        return stored === null ? DEFAULT_COMPARTMENT_VARIANT : normalizeCompartmentVariant(stored)
    } catch {
        return DEFAULT_COMPARTMENT_VARIANT
    }
}

export const saveCompartmentVariant = (variant) => {
    if (typeof window === 'undefined' || !isValidCompartmentVariant(variant)) return
    try {
        window.localStorage.setItem(COMPARTMENT_STORAGE_KEY, variant)
    } catch {
        // Ignore storage quota / private mode failures
    }
}

export const computeMountDistance = (
    fovDeg = 58,
    aspect = 16 / 9,
    safeHalfWidth = CABIN_DIMENSIONS.safeMountHalfWidth
) => {
    const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9
    const halfFovRad = (fovDeg * Math.PI) / 360
    const tanHalfFov = Math.tan(halfFovRad)
    if (tanHalfFov <= 0) return 1.35

    const maxByWidth = safeHalfWidth / (tanHalfFov * Math.max(safeAspect, 0.85))
    return clamp(maxByWidth, 0.78, 1.6)
}

export const computeScrollCoupledCameraY = ({
    stageCenterY,
    viewportHeight,
    halfFrustumHeight,
    baseCamY = 0.08,
    anchorNdcY = 0.42,
    minCamY = -0.52,
    maxCamY = 0.56,
}) => {
    if (
        !Number.isFinite(stageCenterY) ||
        !Number.isFinite(viewportHeight) ||
        viewportHeight <= 0 ||
        !Number.isFinite(halfFrustumHeight) ||
        halfFrustumHeight <= 0
    ) {
        return clamp(baseCamY, minCamY, maxCamY)
    }

    const stageNdcY = 1 - (2 * stageCenterY) / viewportHeight
    const deltaWorldY = (stageNdcY - anchorNdcY) * halfFrustumHeight * 0.65
    return clamp(baseCamY - deltaWorldY, minCamY, maxCamY)
}

export const unprojectScreenRectToPlane = ({
    rect,
    viewport,
    cameraPos,
    mountZ,
    fovDeg = 58,
}) => {
    if (!rect || !viewport || !cameraPos) return null

    const vpWidth = viewport.width
    const vpHeight = viewport.height
    const vpLeft = viewport.left ?? 0
    const vpTop = viewport.top ?? 0

    if (
        !Number.isFinite(vpWidth) ||
        !Number.isFinite(vpHeight) ||
        vpWidth <= 0 ||
        vpHeight <= 0 ||
        !Number.isFinite(rect.width) ||
        !Number.isFinite(rect.height) ||
        rect.width <= 4 ||
        rect.height <= 4
    ) {
        return null
    }

    const distance = cameraPos.z - mountZ
    if (!Number.isFinite(distance) || distance <= 0.05) return null

    const halfH = distance * Math.tan((fovDeg * Math.PI) / 360)
    const halfW = halfH * (vpWidth / vpHeight)

    const uLeft = (rect.left - vpLeft) / vpWidth
    const uRight = (rect.left + rect.width - vpLeft) / vpWidth
    const vTop = (rect.top - vpTop) / vpHeight
    const vBottom = (rect.top + rect.height - vpTop) / vpHeight

    const ndcLeft = 2 * uLeft - 1
    const ndcRight = 2 * uRight - 1
    const ndcTop = 1 - 2 * vTop
    const ndcBottom = 1 - 2 * vBottom

    const worldLeft = cameraPos.x + ndcLeft * halfW
    const worldRight = cameraPos.x + ndcRight * halfW
    const worldTop = cameraPos.y + ndcTop * halfH
    const worldBottom = cameraPos.y + ndcBottom * halfH

    return {
        left: worldLeft,
        right: worldRight,
        top: worldTop,
        bottom: worldBottom,
        width: worldRight - worldLeft,
        height: worldTop - worldBottom,
        centerX: (worldLeft + worldRight) * 0.5,
        centerY: (worldTop + worldBottom) * 0.5,
        z: mountZ,
    }
}
