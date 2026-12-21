/**
 * Exact 2D-to-2D projective homography solver producing a hardware-accelerated
 * CSS `matrix3d(...)` transform that maps a source rectangle `(0, 0) -> (srcW, srcH)`
 * onto an arbitrary convex destination quadrilateral `[topLeft, topRight, bottomRight, bottomLeft]`.
 *
 * Uses Gaussian elimination with partial pivoting (zero external dependencies).
 */

const solveLinearSystem8x8 = (matrix, rhs) => {
    const n = 8
    const a = matrix.map((row, idx) => [...row, rhs[idx]])

    for (let col = 0; col < n; col++) {
        // Partial pivoting for numerical stability
        let pivotRow = col
        let maxAbs = Math.abs(a[col][col])
        for (let r = col + 1; r < n; r++) {
            const candidate = Math.abs(a[r][col])
            if (candidate > maxAbs) {
                maxAbs = candidate
                pivotRow = r
            }
        }
        if (maxAbs < 1e-12) return null

        if (pivotRow !== col) {
            const tmp = a[col]
            a[col] = a[pivotRow]
            a[pivotRow] = tmp
        }

        const pivotVal = a[col][col]
        for (let r = col + 1; r < n; r++) {
            const factor = a[r][col] / pivotVal
            if (factor === 0) continue
            for (let c = col; c <= n; c++) {
                a[r][c] -= factor * a[col][c]
            }
        }
    }

    // Back substitution
    const solution = new Array(n).fill(0)
    for (let r = n - 1; r >= 0; r--) {
        let sum = a[r][n]
        for (let c = r + 1; c < n; c++) {
            sum -= a[r][c] * solution[c]
        }
        solution[r] = sum / a[r][r]
    }
    return solution
}

/**
 * Solves the 3x3 projective homography `H` (normalized with h22 = 1) mapping
 * source rectangle `(0, 0) -> (srcWidth, srcHeight)` to 4 target corners.
 *
 * @returns {number[] | null} 9-element row-major homography `[h00, h01, h02, h10, h11, h12, h20, h21, 1]`
 */
export const computeHomography = (srcWidth, srcHeight, dstCorners) => {
    if (
        !Number.isFinite(srcWidth) ||
        !Number.isFinite(srcHeight) ||
        srcWidth <= 0 ||
        srcHeight <= 0 ||
        !Array.isArray(dstCorners) ||
        dstCorners.length !== 4
    ) {
        return null
    }

    const srcCorners = [
        { x: 0, y: 0 },
        { x: srcWidth, y: 0 },
        { x: srcWidth, y: srcHeight },
        { x: 0, y: srcHeight },
    ]

    const matrix = []
    const rhs = []

    for (let i = 0; i < 4; i++) {
        const s = srcCorners[i]
        const d = dstCorners[i]
        if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y)) return null

        matrix.push([s.x, s.y, 1, 0, 0, 0, -d.x * s.x, -d.x * s.y])
        rhs.push(d.x)

        matrix.push([0, 0, 0, s.x, s.y, 1, -d.y * s.x, -d.y * s.y])
        rhs.push(d.y)
    }

    const h = solveLinearSystem8x8(matrix, rhs)
    if (!h || h.some((v) => !Number.isFinite(v))) return null

    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1]
}

/**
 * Applies a 9-element row-major homography `H` to point `(u, v)`.
 */
export const applyHomography = (H, u, v) => {
    const w = H[6] * u + H[7] * v + H[8]
    return {
        x: (H[0] * u + H[1] * v + H[2]) / w,
        y: (H[3] * u + H[4] * v + H[5]) / w,
    }
}

/**
 * Converts a source rectangle + 4 destination corners directly into a
 * column-major CSS `matrix3d(...)` string for use with `transform-origin: 0 0`.
 */
export const computeCssMatrix3d = (srcWidth, srcHeight, dstCorners) => {
    const H = computeHomography(srcWidth, srcHeight, dstCorners)
    if (!H) return null

    const [h00, h01, h02, h10, h11, h12, h20, h21, h22] = H
    // CSS matrix3d uses column-major order:
    // col0 = [h00, h10, 0, h20], col1 = [h01, h11, 0, h21],
    // col2 = [0,   0,   1, 0  ], col3 = [h02, h12, 0, h22]
    const values = [
        h00, h10, 0, h20,
        h01, h11, 0, h21,
        0, 0, 1, 0,
        h02, h12, 0, h22,
    ].map((n) => (Math.abs(n) < 1e-12 ? 0 : Number(n.toFixed(10))))

    return `matrix3d(${values.join(', ')})`
}

/**
 * Scales normalized `[0..1]` photo corner coordinates into stage pixel coordinates.
 */
export const resolveQuadInStage = (normalizedQuad, stageWidth, stageHeight) => {
    const { topLeft, topRight, bottomRight, bottomLeft } = normalizedQuad
    return [
        { x: topLeft.u * stageWidth, y: topLeft.v * stageHeight },
        { x: topRight.u * stageWidth, y: topRight.v * stageHeight },
        { x: bottomRight.u * stageWidth, y: bottomRight.v * stageHeight },
        { x: bottomLeft.u * stageWidth, y: bottomLeft.v * stageHeight },
    ]
}
