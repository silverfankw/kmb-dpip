const DEFAULT_ROTATE_DEG = -70
const DEFAULT_FIT_MARGIN = 2

export function computeRotatedBoxFitScale({
    pivotX,
    pivotY,
    originX = 0,
    originY = 0,
    width,
    height,
    scaleX = 1,
    visualScaleY = 1,
    angleDeg = DEFAULT_ROTATE_DEG,
    containerWidth,
    margin = DEFAULT_FIT_MARGIN,
}) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        return 1
    }
    if (!Number.isFinite(pivotX) || !Number.isFinite(pivotY) || !Number.isFinite(containerWidth) || containerWidth <= 0) {
        return 1
    }

    const safeScaleX = Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1
    const safeVisualScaleY = Number.isFinite(visualScaleY) && visualScaleY > 0 ? visualScaleY : 1
    const safeAngleDeg = Number.isFinite(angleDeg) ? angleDeg : DEFAULT_ROTATE_DEG
    const rad = (safeAngleDeg * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)

    const minLx = -originX
    const maxLx = width - originX
    const minLy = -originY * safeVisualScaleY
    const maxLy = (height - originY) * safeVisualScaleY

    let minDy = Infinity
    let maxDx = -Infinity

    for (const lx of [minLx, maxLx]) {
        const ux = lx * safeScaleX
        for (const ly of [minLy, maxLy]) {
            const dx = ux * cos - ly * sin
            const dy = ux * sin + ly * cos
            if (dy < minDy) minDy = dy
            if (dx > maxDx) maxDx = dx
        }
    }

    const nameTop = pivotY + minDy
    const nameRight = pivotX + maxDx
    const topScale = nameTop < margin && pivotY > nameTop
        ? (pivotY - margin) / (pivotY - nameTop)
        : 1
    const rightScale = nameRight > containerWidth - margin && nameRight > pivotX
        ? (containerWidth - pivotX - margin) / (nameRight - pivotX)
        : 1

    return Math.max(0, Math.min(1, topScale, rightScale))
}
