import * as THREE from 'three'
import { getSharedStopCycleOrigin } from '../../utils/routeData/stopNameFormatters.js'
import {
    LED_CANVAS_HEIGHT,
    LED_CANVAS_WIDTH,
    buildChinesePhaseStrips,
    buildDotMatrixStrip,
    buildEnglishPhaseStrips,
    projectStripToMatrix,
    renderDotMatrixFrameToCanvas,
    resolveDisplayMessages,
    resolveLedTimelineState,
} from './ledDotMatrix'

const makeCanvas = (width, height) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas
}

const finalizeTexture = (canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) => {
    const texture = new THREE.CanvasTexture(canvas)
    if (srgb) {
        texture.colorSpace = THREE.SRGBColorSpace
    }
    if (repeatX > 1 || repeatY > 1) {
        texture.wrapS = THREE.RepeatWrapping
        texture.wrapT = THREE.RepeatWrapping
        texture.repeat.set(repeatX, repeatY)
    }
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
}

export const createWoodGrainTexture = () => {
    const canvas = makeCanvas(512, 512)
    const ctx = canvas.getContext('2d')

    const baseGrad = ctx.createLinearGradient(0, 0, 512, 512)
    baseGrad.addColorStop(0, '#6e4d34')
    baseGrad.addColorStop(0.5, '#7e593d')
    baseGrad.addColorStop(1, '#5e412b')
    ctx.fillStyle = baseGrad
    ctx.fillRect(0, 0, 512, 512)

    for (let i = 0; i < 240; i++) {
        const y = (i / 240) * 512
        const alpha = 0.045 + (i % 7) * 0.015
        ctx.strokeStyle = i % 2 === 0 ? `rgba(38, 22, 12, ${alpha})` : `rgba(168, 126, 86, ${alpha * 0.72})`
        ctx.lineWidth = 1 + (i % 3) * 0.8
        ctx.beginPath()
        for (let x = 0; x <= 512; x += 24) {
            const wave = Math.sin(x * 0.018 + i * 0.37) * 4.5 + Math.cos(x * 0.045 - i * 0.2) * 2
            if (x === 0) ctx.moveTo(x, y + wave)
            else ctx.lineTo(x, y + wave)
        }
        ctx.stroke()
    }

    return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 })
}

export const createTransitFloorTexture = () => {
    const canvas = makeCanvas(512, 512)
    const ctx = canvas.getContext('2d')

    const grad = ctx.createLinearGradient(0, 0, 512, 0)
    grad.addColorStop(0, '#262a31')
    grad.addColorStop(0.5, '#353a43')
    grad.addColorStop(1, '#252930')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)

    // Mineral safety-vinyl speckles (characteristic of KMB E500 MMC non-slip floor)
    let seed = 1356
    const rand = () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
    }

    const palette = ['#c9c5bc', '#91949a', '#232427', '#dfd8c8', '#6f7278']
    for (let i = 0; i < 3400; i++) {
        const x = rand() * 512
        const y = rand() * 512
        const size = 0.8 + rand() * 1.9
        ctx.fillStyle = palette[i % palette.length]
        ctx.globalAlpha = 0.2 + rand() * 0.38
        ctx.fillRect(x, y, size, size)
    }
    ctx.globalAlpha = 1

    return finalizeTexture(canvas, { repeatX: 3, repeatY: 14 })
}

export const createLedDotMatrixDisplay = (initialZh = '', initialEn = '') => {
    const canvas = makeCanvas(LED_CANVAS_WIDTH, LED_CANVAS_HEIGHT)
    const { zhText: initZh, enText: initEn } = resolveDisplayMessages(initialZh, initialEn)
    const initialStrips = buildChinesePhaseStrips(initZh)
    const initialStrip = initialStrips[0] ?? buildEnglishPhaseStrips(initEn)[0] ?? buildDotMatrixStrip('')
    renderDotMatrixFrameToCanvas(canvas, projectStripToMatrix(initialStrip, 0, 0))

    const texture = finalizeTexture(canvas)
    texture.anisotropy = 8

    const state = {
        sourceKey: '',
        zhStrips: [],
        enStrips: [],
        renderedFrameKey: '',
    }

    const update = ({
        stopZh = '',
        stopEn = '',
        syncKey = '',
        nowMs = 0,
        reducedMotion = false,
    } = {}) => {
        const { zhText, enText } = resolveDisplayMessages(stopZh, stopEn)
        const effectiveSyncKey = syncKey || `${zhText}\n${enText}`
        const nextSourceKey = `${effectiveSyncKey}\n${zhText}\n${enText}`

        if (state.sourceKey !== nextSourceKey) {
            state.sourceKey = nextSourceKey
            state.zhStrips = buildChinesePhaseStrips(zhText)
            state.enStrips = buildEnglishPhaseStrips(enText)
            state.renderedFrameKey = ''
        }

        const originMs = getSharedStopCycleOrigin(effectiveSyncKey, nowMs)
        const elapsedMs = Math.max(0, nowMs - originMs)
        const timeline = resolveLedTimelineState({
            zhStrips: state.zhStrips,
            enStrips: state.enStrips,
            preferEnglishFirst: false,
            elapsedMs,
            reducedMotion,
        })

        const compositeKey = `${nextSourceKey}|${timeline.frameKey}`
        if (state.renderedFrameKey !== compositeKey) {
            state.renderedFrameKey = compositeKey
            const frame = projectStripToMatrix(timeline.strip, timeline.scrollCol, timeline.yOffset)
            renderDotMatrixFrameToCanvas(canvas, frame)
            texture.needsUpdate = true
        }
    }

    return { canvas, texture, update }
}

export const createWelcomeLedTexture = () => createLedDotMatrixDisplay().texture

export const createAirVentGrilleTexture = () => {
    const canvas = makeCanvas(128, 256)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#0c0e12'
    ctx.fillRect(0, 0, 128, 256)

    // Horizontal recessed black louvered AC vent slats
    for (let y = 10; y < 246; y += 9) {
        ctx.fillStyle = '#1f232a'
        ctx.fillRect(10, y, 108, 4)
        ctx.fillStyle = '#06080b'
        ctx.fillRect(10, y + 4, 108, 5)
    }

    // Subtle center louver divider rib
    ctx.fillStyle = '#14171d'
    ctx.fillRect(61, 8, 6, 240)

    return finalizeTexture(canvas)
}

export const createCeilingHatchTexture = () => {
    const canvas = makeCanvas(256, 256)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#e5e0d4'
    ctx.fillRect(0, 0, 256, 256)

    // Subtle flush-mounted rounded-rectangle inspection hatch seam
    const r = 18
    const pad = 12
    const w = 256 - pad * 2
    const h = 256 - pad * 2
    ctx.strokeStyle = 'rgba(72, 68, 60, 0.45)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(pad + r, pad)
    ctx.lineTo(pad + w - r, pad)
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r)
    ctx.lineTo(pad + w, pad + h - r)
    ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h)
    ctx.lineTo(pad + r, pad + h)
    ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r)
    ctx.lineTo(pad, pad + r)
    ctx.quadraticCurveTo(pad, pad, pad + r, pad)
    ctx.closePath()
    ctx.stroke()

    // Small flush quarter-turn fasteners along the perimeter
    ctx.fillStyle = 'rgba(84, 80, 72, 0.55)'
    for (const [fx, fy] of [[42, 30], [214, 30], [42, 226], [214, 226], [128, 30], [128, 226]]) {
        ctx.beginPath()
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2)
        ctx.fill()
    }

    return finalizeTexture(canvas)
}

const cachedThemeCanvases = new Map()
let blurScratchCanvas = null
let blurScratchCtx = null
let cachedPhotoGrainCanvas = null

const drawBlurredLayer = (targetCtx, width, height, blurPx, drawFn) => {
    if (!blurScratchCanvas) {
        blurScratchCanvas = makeCanvas(width, height)
        blurScratchCtx = blurScratchCanvas.getContext('2d')
    } else if (blurScratchCanvas.width !== width || blurScratchCanvas.height !== height) {
        blurScratchCanvas.width = width
        blurScratchCanvas.height = height
    } else {
        blurScratchCtx.clearRect(0, 0, width, height)
    }

    blurScratchCtx.save()
    blurScratchCtx.globalAlpha = 1
    drawFn(blurScratchCtx)
    blurScratchCtx.restore()

    targetCtx.save()
    if ('filter' in targetCtx && blurPx > 0) {
        targetCtx.filter = `blur(${blurPx}px)`
    }
    targetCtx.drawImage(blurScratchCanvas, 0, 0)
    targetCtx.restore()
}

const getOrCreateThemeCanvas = (cacheKey, width, height, paintFn) => {
    const existing = cachedThemeCanvases.get(cacheKey)
    if (existing) return existing
    const canvas = makeCanvas(width, height)
    paintFn(canvas.getContext('2d'), width, height)
    cachedThemeCanvases.set(cacheKey, canvas)
    return canvas
}

export const createRearviewMirrorTexture = (isLight = false) => {
    const canvas = getOrCreateThemeCanvas(`mirror:${isLight ? 'light' : 'dark'}`, 192, 256, (ctx) => {
        // Reflected cabin interior: arched ceiling, window light, dark seat backs & orange pole
        const bg = ctx.createLinearGradient(0, 0, 192, 256)
        if (isLight) {
            bg.addColorStop(0, '#c8c3b8')
            bg.addColorStop(0.35, '#8c8a82')
            bg.addColorStop(0.68, '#2d3138')
            bg.addColorStop(1, '#181b20')
        } else {
            bg.addColorStop(0, '#3a4252')
            bg.addColorStop(0.38, '#202632')
            bg.addColorStop(0.72, '#11151d')
            bg.addColorStop(1, '#090c12')
        }
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, 192, 256)

        // Bright reflected window/aisle highlight patch on lower right
        ctx.fillStyle = isLight ? 'rgba(240, 248, 255, 0.72)' : 'rgba(147, 197, 253, 0.28)'
        ctx.beginPath()
        ctx.ellipse(142, 178, 38, 52, -0.18, 0, Math.PI * 2)
        ctx.fill()

        // Reflected orange vertical stanchion pole running down the left-center of the mirror
        const poleGrad = ctx.createLinearGradient(58, 0, 82, 0)
        poleGrad.addColorStop(0, '#9a5814')
        poleGrad.addColorStop(0.45, '#ea9c32')
        poleGrad.addColorStop(1, '#7c440e')
        ctx.fillStyle = poleGrad
        ctx.fillRect(60, 12, 20, 232)

        // Reflected dark passenger head/seat silhouettes on right
        ctx.fillStyle = 'rgba(15, 18, 24, 0.78)'
        ctx.beginPath()
        ctx.ellipse(126, 118, 34, 46, 0.12, 0, Math.PI * 2)
        ctx.fill()

        // Crisp diagonal glass sheen reflection
        const sheen = ctx.createLinearGradient(0, 0, 192, 192)
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)')
        sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.04)')
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = sheen
        ctx.fillRect(0, 0, 192, 256)
    })

    return finalizeTexture(canvas)
}

export const createLeftGreenSignTexture = () => {
    const canvas = makeCanvas(160, 128)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#15803d'
    ctx.fillRect(0, 0, 160, 128)
    ctx.strokeStyle = '#dcfce7'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 148, 116)

    ctx.fillStyle = '#fde68a'
    ctx.fillRect(18, 22, 124, 46)
    ctx.fillStyle = '#14532d'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 22px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('太平門', 80, 46)

    ctx.fillStyle = '#f0fdf4'
    ctx.font = '700 18px Arial, sans-serif'
    ctx.fillText('EXIT', 80, 94)

    return finalizeTexture(canvas)
}

export const createLeftRedWarningTexture = () => {
    const canvas = makeCanvas(192, 64)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#b91c1c'
    ctx.fillRect(0, 0, 192, 64)
    ctx.strokeStyle = '#fee2e2'
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, 184, 56)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 18px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('嚴禁站立', 96, 24)
    ctx.font = '700 12px Arial, sans-serif'
    ctx.fillText('NO STANDING', 96, 46)

    return finalizeTexture(canvas)
}

export const createCabNoticeStripTexture = () => {
    const canvas = makeCanvas(512, 48)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#f1f5f9'
    ctx.fillRect(0, 0, 512, 48)
    ctx.fillStyle = '#b91c1c'
    ctx.fillRect(0, 0, 512, 6)
    ctx.fillRect(0, 42, 512, 6)

    ctx.fillStyle = '#1e293b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 20px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('行車時請勿與車長談話  DO NOT TALK TO BUS CAPTAIN', 256, 25)

    return finalizeTexture(canvas)
}

export const createVogelSeatCushionTexture = (isPriority = false) => {
    const canvas = makeCanvas(512, 640)
    const ctx = canvas.getContext('2d')

    const centerColor = isPriority ? '#a52630' : '#4d3528'
    const centerDark = isPriority ? '#7d1b23' : '#3a261c'
    const bolsterColor = isPriority ? '#e2d7c3' : '#d7c8af'
    const bolsterShade = isPriority ? '#c9bba3' : '#bda98c'

    const centerGrad = ctx.createLinearGradient(0, 0, 0, 640)
    centerGrad.addColorStop(0, centerColor)
    centerGrad.addColorStop(0.65, centerColor)
    centerGrad.addColorStop(1, centerDark)
    ctx.fillStyle = centerGrad
    ctx.fillRect(0, 0, 512, 640)

    const leftGrad = ctx.createLinearGradient(0, 0, 145, 0)
    leftGrad.addColorStop(0, bolsterShade)
    leftGrad.addColorStop(1, bolsterColor)
    ctx.fillStyle = leftGrad
    ctx.beginPath()
    ctx.moveTo(0, 130)
    ctx.quadraticCurveTo(105, 165, 118, 320)
    ctx.quadraticCurveTo(130, 490, 138, 640)
    ctx.lineTo(0, 640)
    ctx.closePath()
    ctx.fill()

    const rightGrad = ctx.createLinearGradient(367, 0, 512, 0)
    rightGrad.addColorStop(0, bolsterColor)
    rightGrad.addColorStop(1, bolsterShade)
    ctx.fillStyle = rightGrad
    ctx.beginPath()
    ctx.moveTo(512, 130)
    ctx.quadraticCurveTo(407, 165, 394, 320)
    ctx.quadraticCurveTo(382, 490, 374, 640)
    ctx.lineTo(512, 640)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = 'rgba(28, 18, 12, 0.48)'
    ctx.lineWidth = 3
    ctx.setLineDash([7, 5])
    ctx.beginPath()
    ctx.moveTo(4, 134)
    ctx.quadraticCurveTo(107, 168, 120, 320)
    ctx.quadraticCurveTo(132, 490, 140, 640)
    ctx.moveTo(508, 134)
    ctx.quadraticCurveTo(405, 168, 392, 320)
    ctx.quadraticCurveTo(380, 490, 372, 640)
    ctx.stroke()

    return finalizeTexture(canvas)
}

export const createSeatbackStickerTexture = () => {
    const canvas = makeCanvas(320, 180)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#f4f6f8'
    ctx.fillRect(0, 0, 320, 180)
    ctx.fillStyle = '#145a38'
    ctx.fillRect(0, 42, 320, 138)

    ctx.fillStyle = '#1e293b'
    ctx.font = '700 18px "Microsoft JhengHei", Arial, sans-serif'
    ctx.fillText('乘客資訊 · KMB', 16, 28)

    ctx.fillStyle = '#e2f5ea'
    ctx.font = '700 20px Arial, sans-serif'
    ctx.fillText('HEARTBEAT OF CITY', 16, 78)
    ctx.fillStyle = '#a7f3d0'
    ctx.font = '600 15px "Microsoft JhengHei", Arial, sans-serif'
    ctx.fillText('緊握扶手 · 安全乘車', 16, 108)

    return finalizeTexture(canvas)
}

export const createExitSignTexture = () => {
    const canvas = makeCanvas(512, 112)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 512, 112)
    ctx.fillStyle = '#15803d'
    ctx.fillRect(10, 10, 492, 92)
    ctx.strokeStyle = '#86efac'
    ctx.lineWidth = 4
    ctx.strokeRect(14, 14, 484, 84)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 44px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('出 口  EXIT', 256, 58)

    return finalizeTexture(canvas)
}

export const createStaircaseNoticeTexture = () => {
    const canvas = makeCanvas(320, 160)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, 320, 160)
    ctx.fillStyle = '#b91c1c'
    ctx.fillRect(0, 0, 320, 46)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = '700 22px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('通往上層 · UPPER DECK', 160, 31)

    ctx.fillStyle = '#1e293b'
    ctx.font = '700 26px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('請緊握扶手', 160, 96)
    ctx.fillStyle = '#475569'
    ctx.font = '700 18px Arial, sans-serif'
    ctx.fillText('HOLD THE HANDRAIL', 160, 130)

    return finalizeTexture(canvas)
}

const drawRoundedRectPath = (ctx, x, y, w, h, r) => {
    const radius = Math.min(r, w * 0.5, h * 0.5)
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + w - radius, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
    ctx.lineTo(x + w, y + h - radius)
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
    ctx.lineTo(x + radius, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
}

/**
 * Generates the curved-top orange "E-payment Available / 接受電子支付" header sign
 * mounted atop the KMB lower-deck e-payment reader, complete with phone-tap graphic & downward arrow.
 */
export const createEpaymentTopSignTexture = () => {
    const canvas = makeCanvas(320, 176)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 320, 176)

    // Asymmetric curved-top orange acrylic sign silhouette (rounded hump left, sloped straight top right)
    ctx.beginPath()
    ctx.moveTo(10, 166)
    ctx.lineTo(24, 58)
    ctx.quadraticCurveTo(36, 10, 96, 10)
    ctx.quadraticCurveTo(132, 10, 152, 26)
    ctx.lineTo(298, 42)
    ctx.quadraticCurveTo(312, 44, 310, 60)
    ctx.lineTo(298, 166)
    ctx.closePath()

    const bg = ctx.createLinearGradient(0, 10, 0, 168)
    bg.addColorStop(0, '#f39c12')
    bg.addColorStop(0.55, '#e6860b')
    bg.addColorStop(1, '#cf7106')
    ctx.fillStyle = bg
    ctx.fill()

    ctx.strokeStyle = 'rgba(255, 232, 180, 0.55)'
    ctx.lineWidth = 3
    ctx.stroke()

    // Left white line-art graphic: hand holding smartphone scanning/tapping
    ctx.save()
    ctx.strokeStyle = '#fff9ed'
    ctx.lineWidth = 3.2
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.translate(64, 86)
    ctx.rotate(0.14)
    drawRoundedRectPath(ctx, -20, -34, 38, 62, 6)
    ctx.stroke()
    ctx.strokeRect(-14, -24, 26, 36)
    // Contactless wave arcs above phone
    for (const r of [9, 16]) {
        ctx.beginPath()
        ctx.arc(0, -10, r, -Math.PI * 0.78, -Math.PI * 0.22)
        ctx.stroke()
    }
    // Stylized fingers gripping phone side
    ctx.beginPath()
    ctx.moveTo(-22, 2)
    ctx.quadraticCurveTo(-34, 16, -24, 36)
    ctx.lineTo(14, 38)
    ctx.moveTo(18, 8)
    ctx.lineTo(26, 16)
    ctx.lineTo(18, 28)
    ctx.stroke()
    ctx.restore()

    // Bilingual header text ("E-payment Available" / "接受電子支付")
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = '700 20px "Bahnschrift", Arial, sans-serif'
    ctx.fillText('E-payment Available', 112, 56)
    ctx.font = '700 26px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('接受電子支付', 114, 90)

    // Bold white downward arrow pointing toward the QR scanner window
    ctx.fillStyle = '#fff9ed'
    ctx.beginPath()
    ctx.moveTo(156, 108)
    ctx.lineTo(182, 108)
    ctx.lineTo(182, 134)
    ctx.lineTo(198, 134)
    ctx.lineTo(169, 162)
    ctx.lineTo(140, 134)
    ctx.lineTo(156, 134)
    ctx.closePath()
    ctx.fill()

    return finalizeTexture(canvas)
}

/**
 * Generates the light-grey KMB e-payment reader faceplate texture:
 * rounded dark outer bezel, top recessed QR scanner window, concession button pod,
 * red "KMB" center logo, dark fare LCD showing `$10.8`, payment logos, and lower tap pad.
 */
export const createEpaymentReaderTexture = (fullFare = '10.2', { blueLit = true } = {}) => {
    const canvas = makeCanvas(320, 512)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 320, 512)

    // Rounded stadium-cornered matte-black outer bezel
    drawRoundedRectPath(ctx, 4, 4, 312, 504, 86)
    ctx.fillStyle = '#111419'
    ctx.fill()

    // Light warm-grey molded faceplate inside the dark bezel
    drawRoundedRectPath(ctx, 20, 20, 280, 472, 72)
    const faceGrad = ctx.createLinearGradient(20, 20, 300, 492)
    faceGrad.addColorStop(0, '#cfcdc6')
    faceGrad.addColorStop(0.55, '#c2c0b8')
    faceGrad.addColorStop(1, '#b4b2aa')
    ctx.fillStyle = faceGrad
    ctx.fill()

    // Subtle top-left scanner status markings
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(68, 34, 16, 8)
    ctx.fillStyle = '#334155'
    ctx.font = '700 11px Arial, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('QR / NFC', 44, 58)

    // Recessed beveled QR scanner window & central glossy black optical lens
    drawRoundedRectPath(ctx, 94, 62, 118, 92, 10)
    const qrWell = ctx.createLinearGradient(94, 62, 212, 154)
    qrWell.addColorStop(0, '#8d9196')
    qrWell.addColorStop(0.45, '#b6b9bd')
    qrWell.addColorStop(1, '#585c62')
    ctx.fillStyle = qrWell
    ctx.fill()
    ctx.strokeStyle = '#3f444c'
    ctx.lineWidth = 3
    ctx.stroke()

    // Inner angled funnel shading toward optical scanner lens
    ctx.fillStyle = '#30343b'
    ctx.beginPath()
    ctx.moveTo(94, 62)
    ctx.lineTo(132, 92)
    ctx.lineTo(132, 132)
    ctx.lineTo(94, 154)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#090c11'
    ctx.beginPath()
    ctx.arc(162, 112, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)'
    ctx.beginPath()
    ctx.arc(157, 107, 4.5, 0, Math.PI * 2)
    ctx.fill()

    // Top-right dark oval half-fare / concession button pod with silver metallic ring
    drawRoundedRectPath(ctx, 224, 58, 56, 108, 28)
    ctx.fillStyle = '#15181f'
    ctx.fill()
    ctx.strokeStyle = '#9ca3af'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(252, 84, 17, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#2d323b'
    ctx.beginPath()
    ctx.arc(252, 84, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#cbd5e1'
    ctx.textAlign = 'center'
    ctx.font = '700 10px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('長者/小童', 252, 122)
    ctx.font = '700 9px Arial, sans-serif'
    ctx.fillText('HALF', 252, 138)

    // Center red "KMB" logo badge (mounted cleanly between QR window & fare screen)
    drawRoundedRectPath(ctx, 88, 168, 144, 38, 8)
    ctx.fillStyle = '#e2e0d8'
    ctx.fill()
    drawRoundedRectPath(ctx, 106, 173, 108, 28, 6)
    ctx.fillStyle = '#c81e26'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 22px "Bahnschrift", "Arial Black", Arial, sans-serif'
    ctx.fillText('KMB', 160, 188)

    // Small glowing blue-lit rectangular fare LCD screen displaying `$10.2`
    drawRoundedRectPath(ctx, 56, 214, 208, 92, 6)
    const screenGrad = ctx.createLinearGradient(56, 214, 56, 306)
    if (blueLit) {
        screenGrad.addColorStop(0, '#1e4fd6')
        screenGrad.addColorStop(0.55, '#173ca8')
        screenGrad.addColorStop(1, '#0d256e')
    } else {
        screenGrad.addColorStop(0, '#090e17')
        screenGrad.addColorStop(0.84, '#0c1320')
        screenGrad.addColorStop(1, '#1d3557')
    }
    ctx.fillStyle = screenGrad
    ctx.fill()
    ctx.strokeStyle = blueLit ? '#60a5fa' : '#1e293b'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.fillStyle = blueLit ? '#dbeafe' : '#93c5fd'
    ctx.textAlign = 'left'
    ctx.font = '700 14px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('車費', 68, 246)
    ctx.font = '700 11px Arial, sans-serif'
    ctx.fillText('Fare', 69, 263)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'right'
    ctx.font = '700 46px "Bahnschrift", Arial, sans-serif'
    ctx.fillText(`$${fullFare}`, 254, 260)

    // Compact row of accepted e-payment scheme logos (Visa, Mastercard, UnionPay, Alipay, WeChat Pay)
    const logoY = 324
    ctx.fillStyle = '#1d4ed8'
    ctx.fillRect(66, logoY, 26, 16)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = '700 9px Arial, sans-serif'
    ctx.fillText('VISA', 79, logoY + 9)

    ctx.fillStyle = '#dc2626'
    ctx.beginPath()
    ctx.arc(114, logoY + 8, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(124, logoY + 8, 8, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#0f766e'
    ctx.fillRect(144, logoY, 24, 16)
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(144, logoY, 8, 16)
    ctx.fillStyle = '#1d4ed8'
    ctx.fillRect(152, logoY, 8, 16)

    ctx.fillStyle = '#0284c7'
    ctx.fillRect(176, logoY, 18, 16)
    ctx.fillStyle = '#16a34a'
    ctx.fillRect(200, logoY, 18, 16)

    // Right-side recessed circular indicator button beside logos
    ctx.fillStyle = '#9ca3af'
    ctx.beginPath()
    ctx.arc(246, logoY + 12, 16, 0, Math.PI * 2)
    ctx.fill()

    // Lower rounded-square contactless card tap pad with warm-gold outline & NFC hand-card icon
    drawRoundedRectPath(ctx, 76, 358, 168, 114, 26)
    ctx.fillStyle = '#d8d4c6'
    ctx.fill()
    ctx.strokeStyle = '#b9ab86'
    ctx.lineWidth = 4
    ctx.stroke()

    // Contactless wave arcs + stylized card & hand tap emblem
    ctx.save()
    ctx.strokeStyle = '#33373f'
    ctx.lineWidth = 3.6
    ctx.lineCap = 'round'
    for (const r of [9, 16, 23]) {
        ctx.beginPath()
        ctx.arc(136, 408, r, -0.78, 0.78)
        ctx.stroke()
    }
    drawRoundedRectPath(ctx, 160, 392, 42, 28, 4)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(160, 401)
    ctx.lineTo(202, 401)
    ctx.stroke()
    ctx.restore()

    ctx.fillStyle = '#64686f'
    ctx.textAlign = 'center'
    ctx.font = '700 13px Arial, sans-serif'
    ctx.fillText('TAP CARD / QR', 160, 448)

    return finalizeTexture(canvas)
}

/**
 * Generates the dark-bezeled stepped Hong Kong Octopus card reader faceplate texture:
 * black upper screen displaying `$10.8` (full) and `$5.4` (half/concession) above
 * the bright orange Octopus Möbius ribbon logo sticker.
 */
export const createOctopusReaderTexture = (fullFare = '10.2', halfFare = '5.1', { blueLit = true } = {}) => {
    const canvas = makeCanvas(384, 448)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 384, 448)

    // Helper: stepped L-notch Octopus housing path (wider upper-right status wing, stepped lower-right corner)
    const traceSteppedPath = (pad) => {
        const l = pad
        const t = pad
        const rTop = 384 - pad
        const rBot = 324 - pad
        const stepY = 294 - pad * 0.2
        const b = 448 - pad
        const cr = Math.max(10, 26 - pad * 0.5)
        ctx.beginPath()
        ctx.moveTo(l + cr, t)
        ctx.lineTo(rTop - cr - 10, t)
        ctx.quadraticCurveTo(rTop - 10, t, rTop - 8, t + cr)
        ctx.lineTo(rTop, t + cr + 14)
        ctx.lineTo(rTop, stepY - cr)
        ctx.quadraticCurveTo(rTop, stepY, rTop - cr, stepY)
        ctx.lineTo(rBot + cr, stepY)
        ctx.quadraticCurveTo(rBot, stepY, rBot, stepY + cr)
        ctx.lineTo(rBot, b - cr)
        ctx.quadraticCurveTo(rBot, b, rBot - cr, b)
        ctx.lineTo(l + cr, b)
        ctx.quadraticCurveTo(l, b, l, b - cr)
        ctx.lineTo(l, t + cr)
        ctx.quadraticCurveTo(l, t, l + cr, t)
        ctx.closePath()
    }

    // Matte-black stepped outer bezel
    traceSteppedPath(4)
    ctx.fillStyle = '#0f1217'
    ctx.fill()

    // Light warm-grey faceplate inside the dark bezel
    traceSteppedPath(18)
    const faceGrad = ctx.createLinearGradient(18, 18, 340, 430)
    faceGrad.addColorStop(0, '#c8c6c0')
    faceGrad.addColorStop(0.6, '#bdbbb4')
    faceGrad.addColorStop(1, '#aeaca5')
    ctx.fillStyle = faceGrad
    ctx.fill()

    // Translucent right-wing status light bar strips
    drawRoundedRectPath(ctx, 326, 66, 32, 198, 8)
    ctx.fillStyle = '#d4d1c8'
    ctx.fill()
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Upper glowing blue-lit LCD screen displaying `$10.2` full price and `$5.1` half price
    drawRoundedRectPath(ctx, 34, 44, 280, 214, 8)
    const screenGrad = ctx.createLinearGradient(34, 44, 34, 258)
    if (blueLit) {
        screenGrad.addColorStop(0, '#2563eb')
        screenGrad.addColorStop(0.55, '#1d4ed8')
        screenGrad.addColorStop(1, '#102a7a')
    } else {
        screenGrad.addColorStop(0, '#05080f')
        screenGrad.addColorStop(0.75, '#070b14')
        screenGrad.addColorStop(1, '#0d1729')
    }
    ctx.fillStyle = screenGrad
    ctx.fill()
    ctx.strokeStyle = blueLit ? '#60a5fa' : '#1e293b'
    ctx.lineWidth = 3
    ctx.stroke()

    // Subtle diagonal glass highlight across the blue-lit Octopus screen
    const sheen = ctx.createLinearGradient(34, 44, 240, 180)
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)')
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)')
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = sheen
    ctx.fillRect(36, 46, 276, 210)

    // Full fare `$10.2` in crisp bright white
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 84px "Bahnschrift", Arial, sans-serif'
    ctx.fillText(`$${fullFare}`, 176, 114)

    // Half / concession fare label + `$5.1`
    ctx.fillStyle = '#dbeafe'
    ctx.textAlign = 'left'
    ctx.font = '700 18px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('特惠', 50, 174)
    ctx.font = '700 11px Arial, sans-serif'
    ctx.fillText('Concession', 48, 192)

    ctx.fillStyle = '#eff6ff'
    ctx.textAlign = 'center'
    ctx.font = '700 46px "Bahnschrift", Arial, sans-serif'
    ctx.fillText(`$${halfFare}`, 184, 182)

    // Small bilingual prompt footer inside the screen
    ctx.fillStyle = blueLit ? '#bfdbfe' : '#7c8ea8'
    ctx.textAlign = 'left'
    ctx.font = '600 12px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('請拍八達通卡  Tap Octopus Card', 50, 224)
    ctx.font = '500 10px Arial, sans-serif'
    ctx.fillText('Enjoy your journey · 祝君旅途愉快', 50, 242)

    // Lower bright vermilion-orange Octopus logo sticker
    drawRoundedRectPath(ctx, 56, 286, 212, 122, 12)
    const stickerGrad = ctx.createLinearGradient(56, 286, 268, 408)
    stickerGrad.addColorStop(0, '#ee6028')
    stickerGrad.addColorStop(1, '#dc491b')
    ctx.fillStyle = stickerGrad
    ctx.fill()

    // Iconic Octopus Möbius infinity ribbon (warm golden-orange left loop + royal-blue & teal right loop)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // Right blue/teal figure-8 tail
    ctx.strokeStyle = '#1e3a8a'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.moveTo(100, 368)
    ctx.bezierCurveTo(132, 376, 152, 352, 174, 330)
    ctx.bezierCurveTo(194, 310, 224, 304, 232, 326)
    ctx.stroke()

    ctx.strokeStyle = '#10b981'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(188, 316)
    ctx.bezierCurveTo(212, 304, 232, 314, 230, 332)
    ctx.stroke()

    // Left warm golden-orange sweeping infinity loop
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.moveTo(198, 344)
    ctx.bezierCurveTo(174, 322, 134, 298, 102, 316)
    ctx.bezierCurveTo(74, 332, 78, 370, 114, 372)
    ctx.stroke()
    ctx.restore()

    // Crisp white "八達通" & "Octopus" label inside lower-right of orange sticker
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.font = '700 20px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('八達通', 252, 376)
    ctx.font = '700 13px Arial, sans-serif'
    ctx.fillText('Octopus', 252, 396)

    return finalizeTexture(canvas)
}

export const createStopBellFaceTexture = () => {
    const canvas = makeCanvas(128, 256)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#1e2229'
    ctx.fillRect(0, 0, 128, 256)
    ctx.fillStyle = '#d9262e'
    ctx.fillRect(14, 72, 100, 112)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = '700 30px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('鐘', 64, 52)
    ctx.font = '700 26px Arial, sans-serif'
    ctx.fillText('STOP', 64, 138)
    ctx.font = '700 18px Arial, sans-serif'
    ctx.fillText('BELL', 64, 222)

    return finalizeTexture(canvas)
}

export const createWifiBadgeTexture = () => {
    const canvas = makeCanvas(128, 128)
    const ctx = canvas.getContext('2d')

    ctx.clearRect(0, 0, 128, 128)
    ctx.fillStyle = '#d81e28'
    ctx.beginPath()
    ctx.arc(64, 64, 60, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(64, 64, 54, Math.PI * 1.1, Math.PI * 1.9)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#d81e28'
    ctx.lineWidth = 5
    for (const r of [14, 24, 34]) {
        ctx.beginPath()
        ctx.arc(64, 54, r, Math.PI * 1.2, Math.PI * 1.8)
        ctx.stroke()
    }

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = '700 17px "Microsoft JhengHei", Arial, sans-serif'
    ctx.fillText('免費 Wi-Fi', 64, 92)

    return finalizeTexture(canvas)
}

const createSeededRandom = (initialSeed) => {
    let seed = initialSeed
    return () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
    }
}

/**
 * Paints realistic multi-layered, desaturated Hong Kong roadside foliage clusters
 * (deep shadow boughs, organic dappled leaf stippling, and warm sunlit canopy highlights)
 * using single-pass offscreen layer blurs instead of per-shape blur calls.
 */
const paintRealisticFoliageBand = (ctx, { width, height, xStart, xEnd, yTop, yBottom, clusterCount, rand }) => {
    const deepShadows = ['#243120', '#2d3b26', '#33422b']
    const midLeaves = ['#3e5034', '#4b5e3e', '#596d49', '#647753']
    const sunlitTips = ['#7a8c66', '#8f9f79', '#a5b28e', '#bcc5a4']

    // 1. Soft recessed dark canopy shadow mass (single composite blur pass)
    drawBlurredLayer(ctx, width, height, 4.5, (layerCtx) => {
        const shadowCount = Math.floor(clusterCount * 0.45)
        for (let i = 0; i < shadowCount; i++) {
            const cx = xStart + rand() * (xEnd - xStart)
            const cy = yTop + (0.25 + rand() * 0.72) * (yBottom - yTop)
            const rx = 24 + rand() * 48
            const ry = 14 + rand() * 26
            layerCtx.fillStyle = deepShadows[i % deepShadows.length]
            layerCtx.globalAlpha = 0.52 + rand() * 0.25
            layerCtx.beginPath()
            layerCtx.ellipse(cx, cy, rx, ry, (rand() - 0.5) * 0.35, 0, Math.PI * 2)
            layerCtx.fill()
        }
    })

    // 2. Irregular woody trunk & branch hints + fine organic stippled foliage clusters (single composite blur pass)
    drawBlurredLayer(ctx, width, height, 1.5, (layerCtx) => {
        layerCtx.strokeStyle = 'rgba(54, 48, 40, 0.48)'
        const trunkCount = Math.max(4, Math.floor((xEnd - xStart) / 140))
        for (let i = 0; i < trunkCount; i++) {
            const bx = xStart + 40 + rand() * Math.max(20, xEnd - xStart - 80)
            layerCtx.lineWidth = 4 + rand() * 6
            layerCtx.beginPath()
            layerCtx.moveTo(bx, yBottom + 10)
            layerCtx.quadraticCurveTo(bx + (rand() - 0.5) * 28, (yTop + yBottom) * 0.58, bx + (rand() - 0.5) * 44, yTop + 26)
            layerCtx.stroke()
        }

        for (let i = 0; i < clusterCount; i++) {
            const cx = xStart + rand() * (xEnd - xStart)
            const vNorm = rand()
            const cy = yTop + vNorm * (yBottom - yTop)
            const subLeaves = 5 + Math.floor(rand() * 5)
            const palette = vNorm < 0.38
                ? sunlitTips
                : vNorm < 0.76
                    ? midLeaves
                    : deepShadows
            for (let j = 0; j < subLeaves; j++) {
                const lx = cx + (rand() - 0.5) * 34
                const ly = cy + (rand() - 0.5) * 20
                const r = 3.5 + rand() * 9.5
                layerCtx.fillStyle = palette[Math.floor(rand() * palette.length)]
                layerCtx.globalAlpha = 0.28 + rand() * 0.38
                layerCtx.beginPath()
                layerCtx.ellipse(lx, ly, r * (1.2 + rand() * 0.7), r * (0.65 + rand() * 0.45), (rand() - 0.5) * 0.9, 0, Math.PI * 2)
                layerCtx.fill()
            }
        }
    })
}

/**
 * Adds subtle photographic micro-grain using a single cached 128×128 noise tile pattern
 * so daylight skies & concrete stay organic with virtually zero CPU cost.
 */
const applySubtlePhotoGrain = (ctx, width, height, intensity = 0.04) => {
    if (!cachedPhotoGrainCanvas) {
        const size = 128
        const tile = makeCanvas(size, size)
        const tileCtx = tile.getContext('2d')
        const img = tileCtx.createImageData(size, size)
        const data = img.data
        const grainRand = createSeededRandom(91371)
        for (let i = 0; i < data.length; i += 4) {
            const v = grainRand() > 0.5 ? 255 : 20
            data[i] = v
            data[i + 1] = v
            data[i + 2] = v
            data[i + 3] = Math.floor(grainRand() * 190)
        }
        tileCtx.putImageData(img, 0, 0)
        cachedPhotoGrainCanvas = tile
    }

    ctx.save()
    ctx.globalAlpha = intensity
    ctx.fillStyle = ctx.createPattern(cachedPhotoGrainCanvas, 'repeat')
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
}

/**
 * Generates photographic Hong Kong daytime street & roadside scenery (left/right side windows
 * and front windscreen) with cached offscreen canvases and single-pass layer blurs.
 */
export const createExteriorStreetTexture = (isLight = false, { variant = 'front' } = {}) => {
    const cacheKey = `street:${isLight ? 'light' : 'dark'}:${variant}`
    const width = 1024
    const height = 512

    const canvas = getOrCreateThemeCanvas(cacheKey, width, height, (ctx) => {
        const rand = createSeededRandom(variant === 'side-foliage' ? 42819 : 79313)

        if (isLight) {
            if (variant === 'side-foliage') {
                // 1. Natural overcast-sunlit Hong Kong daytime sky with humid atmospheric horizon haze
                const sky = ctx.createLinearGradient(0, 0, 0, height)
                sky.addColorStop(0, '#cfdbe4')
                sky.addColorStop(0.24, '#e3ebef')
                sky.addColorStop(0.46, '#edf1ee')
                sky.addColorStop(0.68, '#b6bbb5')
                sky.addColorStop(1, '#7a7e7b')
                ctx.fillStyle = sky
                ctx.fillRect(0, 0, width, height)

                // 2. Soft out-of-focus distant Hong Kong residential towers & hillside silhouettes (single blur pass)
                drawBlurredLayer(ctx, width, height, 4, (layerCtx) => {
                    const towerTones = ['#bcc6ce', '#c7cfd5', '#aeb9c2', '#cfd5d9', '#b5bec6']
                    for (let bx = -20; bx < width + 40;) {
                        const bw = 48 + Math.floor(rand() * 76)
                        const topY = 48 + Math.floor(rand() * 96)
                        layerCtx.fillStyle = towerTones[Math.floor(rand() * towerTones.length)]
                        layerCtx.fillRect(bx, topY, bw, 230 - topY)

                        layerCtx.fillStyle = 'rgba(248, 252, 255, 0.34)'
                        layerCtx.fillRect(bx, topY, 6, 230 - topY)
                        layerCtx.fillStyle = 'rgba(72, 86, 98, 0.22)'
                        for (let wy = topY + 12; wy < 224; wy += 14) {
                            for (let wx = bx + 10; wx < bx + bw - 10; wx += 14) {
                                layerCtx.fillRect(wx, wy, 7, 6)
                            }
                        }
                        bx += bw + 14 + Math.floor(rand() * 38)
                    }

                    layerCtx.fillStyle = 'rgba(130, 148, 122, 0.45)'
                    layerCtx.beginPath()
                    layerCtx.moveTo(0, 238)
                    for (let x = 0; x <= width; x += 96) {
                        layerCtx.lineTo(x, 162 + Math.sin(x * 0.01) * 26 + (rand() - 0.5) * 18)
                    }
                    layerCtx.lineTo(width, 260)
                    layerCtx.lineTo(0, 260)
                    layerCtx.closePath()
                    layerCtx.fill()
                })

                // 3. Multi-layered organic Hong Kong roadside trees & slope vegetation
                paintRealisticFoliageBand(ctx, {
                    width,
                    height,
                    xStart: -30,
                    xEnd: width + 30,
                    yTop: 94,
                    yBottom: 256,
                    clusterCount: 230,
                    rand,
                })

                // 4. Weathered Hong Kong concrete/shotcrete retaining wall & street curb (y = 248..336)
                const wallTop = 248
                const wallH = 88
                const wallGrad = ctx.createLinearGradient(0, wallTop, 0, wallTop + wallH)
                wallGrad.addColorStop(0, '#9fa49e')
                wallGrad.addColorStop(0.18, '#959a94')
                wallGrad.addColorStop(0.75, '#838782')
                wallGrad.addColorStop(1, '#6f736f')
                ctx.fillStyle = wallGrad
                ctx.fillRect(0, wallTop, width, wallH)

                ctx.fillStyle = 'rgba(232, 236, 232, 0.62)'
                ctx.fillRect(0, wallTop, width, 5)
                ctx.fillStyle = 'rgba(42, 46, 42, 0.28)'
                ctx.fillRect(0, wallTop + 5, width, 3)

                // Mottled weathering patches & rain-streak runoff (single blur pass)
                drawBlurredLayer(ctx, width, height, 2.5, (layerCtx) => {
                    for (let i = 0; i < 70; i++) {
                        const wx = rand() * width
                        const wy = wallTop + rand() * wallH
                        layerCtx.fillStyle = rand() > 0.45
                            ? `rgba(58, 63, 56, ${0.06 + rand() * 0.12})`
                            : `rgba(218, 222, 214, ${0.06 + rand() * 0.1})`
                        layerCtx.beginPath()
                        layerCtx.ellipse(wx, wy, 14 + rand() * 40, 6 + rand() * 16, 0, 0, Math.PI * 2)
                        layerCtx.fill()
                    }
                    for (let sx = 60; sx < width; sx += 110 + Math.floor(rand() * 90)) {
                        layerCtx.fillStyle = 'rgba(48, 52, 47, 0.16)'
                        layerCtx.fillRect(sx, wallTop + 6, 3 + rand() * 5, wallH - 10)
                    }
                })

                ctx.strokeStyle = 'rgba(54, 58, 54, 0.24)'
                ctx.lineWidth = 1.5
                for (let jx = 96; jx < width; jx += 192) {
                    ctx.beginPath()
                    ctx.moveTo(jx, wallTop + 4)
                    ctx.lineTo(jx, wallTop + wallH)
                    ctx.stroke()
                }

                // 5. Iconic Hong Kong silver-grey tubular pedestrian roadside railings (single blur pass)
                drawBlurredLayer(ctx, width, height, 1, (layerCtx) => {
                    const railTopY = 278
                    const railBotY = 326
                    layerCtx.fillStyle = 'rgba(214, 220, 224, 0.65)'
                    layerCtx.fillRect(0, railTopY, width, 4)
                    layerCtx.fillStyle = 'rgba(130, 138, 144, 0.55)'
                    layerCtx.fillRect(0, railTopY + 4, width, 2.5)
                    layerCtx.fillStyle = 'rgba(202, 208, 212, 0.5)'
                    layerCtx.fillRect(0, railBotY, width, 3.5)
                    for (let px = 28; px < width; px += 76) {
                        layerCtx.fillStyle = 'rgba(176, 182, 188, 0.58)'
                        layerCtx.fillRect(px, railTopY, 4.5, 62)
                        layerCtx.fillStyle = 'rgba(66, 72, 78, 0.32)'
                        layerCtx.fillRect(px + 4.5, railTopY, 2, 62)
                    }
                })

                // Sidewalk concrete curb & weathered asphalt roadway along lower window edge
                const roadGrad = ctx.createLinearGradient(0, 336, 0, height)
                roadGrad.addColorStop(0, '#b9bcb8')
                roadGrad.addColorStop(0.14, '#a6a9a5')
                roadGrad.addColorStop(0.24, '#7d8183')
                roadGrad.addColorStop(0.55, '#686c6f')
                roadGrad.addColorStop(1, '#4c5053')
                ctx.fillStyle = roadGrad
                ctx.fillRect(0, 336, width, height - 336)

                ctx.fillStyle = 'rgba(38, 42, 44, 0.34)'
                ctx.fillRect(0, 356, width, 5)
                drawBlurredLayer(ctx, width, height, 5.5, (layerCtx) => {
                    layerCtx.fillStyle = 'rgba(40, 48, 42, 0.18)'
                    for (let i = 0; i < 28; i++) {
                        layerCtx.beginPath()
                        layerCtx.ellipse(rand() * width, 344 + rand() * 90, 40 + rand() * 85, 10 + rand() * 18, -0.05, 0, Math.PI * 2)
                        layerCtx.fill()
                    }
                })

                const daylightWash = ctx.createLinearGradient(0, 0, 0, 320)
                daylightWash.addColorStop(0, 'rgba(248, 252, 255, 0.32)')
                daylightWash.addColorStop(0.45, 'rgba(242, 248, 246, 0.14)')
                daylightWash.addColorStop(1, 'rgba(255, 255, 255, 0)')
                ctx.fillStyle = daylightWash
                ctx.fillRect(0, 0, width, 320)

                applySubtlePhotoGrain(ctx, width, height, 0.045)
            } else {
                // FRONT WINDSCREEN: Photographic Hong Kong daylight street receding into natural atmospheric haze
                const vpX = 512
                const vpY = 266

                const sky = ctx.createLinearGradient(0, 0, 0, vpY + 24)
                sky.addColorStop(0, '#c8d9e6')
                sky.addColorStop(0.35, '#e2edf4')
                sky.addColorStop(0.72, '#f2f6f8')
                sky.addColorStop(1, '#fbfcfa')
                ctx.fillStyle = sky
                ctx.fillRect(0, 0, width, vpY + 24)

                // Soft wispy daytime clouds (single blur pass)
                drawBlurredLayer(ctx, width, height, 12, (layerCtx) => {
                    for (let i = 0; i < 14; i++) {
                        layerCtx.fillStyle = `rgba(255, 255, 255, ${0.3 + rand() * 0.35})`
                        layerCtx.beginPath()
                        layerCtx.ellipse(rand() * width, 42 + rand() * 120, 90 + rand() * 150, 18 + rand() * 34, 0, 0, Math.PI * 2)
                        layerCtx.fill()
                    }
                })

                // Distant hazy Hong Kong urban high-rise towers (single blur pass)
                drawBlurredLayer(ctx, width, height, 3.5, (layerCtx) => {
                    const distantBuildings = [
                        [42, 134, 68], [122, 118, 82], [224, 146, 62], [304, 128, 76], [398, 162, 58],
                        [568, 152, 64], [646, 122, 84], [744, 140, 72], [834, 114, 90], [938, 138, 74],
                    ]
                    for (const [bx, by, bw] of distantBuildings) {
                        const bh = vpY - by + 16
                        layerCtx.fillStyle = rand() > 0.5 ? '#c4cfd8' : '#b7c4cf'
                        layerCtx.fillRect(bx, by, bw, bh)
                        layerCtx.fillStyle = 'rgba(255, 255, 255, 0.32)'
                        layerCtx.fillRect(bx, by, 7, bh)
                        layerCtx.fillStyle = 'rgba(84, 98, 112, 0.16)'
                        for (let wy = by + 10; wy < vpY + 2; wy += 12) {
                            layerCtx.fillRect(bx + 10, wy, bw - 18, 4)
                        }
                    }
                    layerCtx.fillStyle = 'rgba(132, 148, 126, 0.48)'
                    layerCtx.fillRect(360, 232, 304, 42)
                    layerCtx.fillStyle = 'rgba(176, 182, 186, 0.65)'
                    layerCtx.fillRect(340, 248, 344, 12)
                })

                // Realistic roadside tree canopies flanking left & right of the Hong Kong avenue
                paintRealisticFoliageBand(ctx, { width, height, xStart: -20, xEnd: 410, yTop: 158, yBottom: 282, clusterCount: 120, rand })
                paintRealisticFoliageBand(ctx, { width, height, xStart: 614, xEnd: 1044, yTop: 158, yBottom: 282, clusterCount: 120, rand })

                // Perspective Hong Kong sunlit grey asphalt roadway receding to (vpX, vpY)
                const groundGrad = ctx.createLinearGradient(0, vpY, 0, height)
                groundGrad.addColorStop(0, '#c2c7c9')
                groundGrad.addColorStop(0.28, '#959a9e')
                groundGrad.addColorStop(0.68, '#73787c')
                groundGrad.addColorStop(1, '#585c60')
                ctx.fillStyle = groundGrad
                ctx.fillRect(0, vpY, width, height - vpY)

                ctx.fillStyle = '#adb0ac'
                ctx.beginPath()
                ctx.moveTo(0, vpY + 6)
                ctx.lineTo(vpX - 96, vpY + 4)
                ctx.lineTo(0, 440)
                ctx.closePath()
                ctx.fill()

                ctx.beginPath()
                ctx.moveTo(width, vpY + 6)
                ctx.lineTo(vpX + 96, vpY + 4)
                ctx.lineTo(width, 440)
                ctx.closePath()
                ctx.fill()

                // Lane markings, streetlamp poles & distant vehicle silhouette (single blur pass)
                drawBlurredLayer(ctx, width, height, 1.8, (layerCtx) => {
                    layerCtx.strokeStyle = 'rgba(236, 240, 242, 0.56)'
                    for (let step = 0; step < 6; step++) {
                        const t0 = 0.08 + step * 0.15
                        const t1 = t0 + 0.08
                        const y0 = vpY + (height - vpY) * (t0 * t0)
                        const y1 = vpY + (height - vpY) * (t1 * t1)
                        layerCtx.lineWidth = 1.5 + t0 * 7
                        layerCtx.beginPath()
                        layerCtx.moveTo(vpX - 18 * t0, y0)
                        layerCtx.lineTo(vpX - 18 * t1, y1)
                        layerCtx.stroke()
                    }

                    layerCtx.strokeStyle = 'rgba(116, 124, 130, 0.45)'
                    for (const [lx, topY, botY, lw] of [[190, 118, 336, 4], [320, 174, 294, 2.5], [704, 174, 294, 2.5], [834, 118, 336, 4]]) {
                        layerCtx.lineWidth = lw
                        layerCtx.beginPath()
                        layerCtx.moveTo(lx, botY)
                        layerCtx.lineTo(lx, topY)
                        layerCtx.stroke()
                    }

                    layerCtx.fillStyle = 'rgba(92, 98, 108, 0.55)'
                    drawRoundedRectPath(layerCtx, vpX - 28, vpY - 8, 56, 30, 6)
                    layerCtx.fill()
                    layerCtx.fillStyle = 'rgba(239, 68, 68, 0.45)'
                    layerCtx.fillRect(vpX - 24, vpY + 6, 9, 4)
                    layerCtx.fillRect(vpX + 15, vpY + 6, 9, 4)
                })

                const bloom = ctx.createRadialGradient(vpX, 172, 24, vpX, 200, 440)
                bloom.addColorStop(0, 'rgba(255, 255, 255, 0.62)')
                bloom.addColorStop(0.45, 'rgba(248, 252, 255, 0.28)')
                bloom.addColorStop(1, 'rgba(255, 255, 255, 0)')
                ctx.fillStyle = bloom
                ctx.fillRect(0, 0, width, height)

                applySubtlePhotoGrain(ctx, width, height, 0.04)
            }
        } else {
            // Hong Kong nighttime urban skyline & neon/amber bokeh
            const night = ctx.createLinearGradient(0, 0, 0, height)
            night.addColorStop(0, '#060a14')
            night.addColorStop(0.5, '#0e172a')
            night.addColorStop(0.68, '#162033')
            night.addColorStop(1, '#090d16')
            ctx.fillStyle = night
            ctx.fillRect(0, 0, width, height)

            ctx.fillStyle = 'rgba(253, 230, 138, 0.3)'
            for (let bx = 30; bx < 980; bx += 135) {
                for (let wy = 70; wy < 280; wy += 20) {
                    for (let wx = bx; wx < bx + 95; wx += 18) {
                        if ((wx * 7 + wy * 13) % 5 !== 0) {
                            ctx.fillRect(wx, wy, 7, 9)
                        }
                    }
                }
            }

            const bokeh = [
                [150, 255, 46, 'rgba(251, 191, 36, 0.42)'],
                [290, 235, 38, 'rgba(244, 63, 94, 0.36)'],
                [430, 268, 54, 'rgba(56, 189, 248, 0.34)'],
                [560, 250, 48, 'rgba(239, 68, 68, 0.40)'],
                [700, 265, 44, 'rgba(251, 191, 36, 0.42)'],
                [840, 242, 50, 'rgba(16, 185, 129, 0.30)'],
            ]
            for (const [cx, cy, r, color] of bokeh) {
                const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r)
                g.addColorStop(0, color)
                g.addColorStop(1, 'rgba(0, 0, 0, 0)')
                ctx.fillStyle = g
                ctx.beginPath()
                ctx.arc(cx, cy, r, 0, Math.PI * 2)
                ctx.fill()
            }
        }
    })

    return finalizeTexture(canvas)
}


export const createFleetPlateTexture = (plateText = 'VK 7596') => {
    const canvas = makeCanvas(256, 64)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, 256, 64)
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 4
    ctx.strokeRect(2, 2, 252, 60)

    ctx.fillStyle = '#64748b'
    ctx.beginPath()
    ctx.arc(16, 32, 4.5, 0, Math.PI * 2)
    ctx.arc(240, 32, 4.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#991b1b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 36px "Bahnschrift", Arial, sans-serif'
    ctx.fillText(plateText, 128, 34)

    return finalizeTexture(canvas)
}

/**
 * Generates a white rectangular fleet registration plate/sticker with bold red sans-serif lettering
 * (e.g. "VC 3277" on the upper-deck LED housing or "VT3493" on the lower-deck front fascia).
 */
export const createFleetStickerTexture = (plateText = 'VC 3277', { roundedPlate = false } = {}) => {
    if (roundedPlate) {
        const canvasW = 432
        const canvasH = 96
        const canvas = makeCanvas(canvasW, canvasH)
        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, canvasW, canvasH)

        // Flat matte white plastic rectangular plate with distinct rounded corners (non-reflective)
        drawRoundedRectPath(ctx, 4, 4, canvasW - 8, canvasH - 8, 15)
        ctx.fillStyle = '#f2f3f5'
        ctx.fill()

        ctx.strokeStyle = 'rgba(190, 195, 202, 0.55)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        // Centered bold crimson-red sans-serif lettering at natural 1:1 scale with tight top/bottom padding
        const tokens = String(plateText).trim().split(/\s+/).filter(Boolean)
        ctx.save()
        ctx.fillStyle = '#ad0d14'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.font = '700 100px Arial, "Helvetica Neue", "Segoe UI", sans-serif'

        const charEntries = []
        tokens.forEach((token, tIdx) => {
            if (tIdx > 0) charEntries.push({ isSpace: true, width: 22 })
            for (const ch of token) {
                charEntries.push({ isSpace: false, ch, width: ctx.measureText(ch).width })
            }
        })

        const visibleChars = charEntries.filter((e) => !e.isSpace)
        const baseWidth = charEntries.reduce((sum, e) => sum + e.width, 0)
        const targetWidth = 372
        const gapCount = Math.max(1, visibleChars.length - 1)
        const extraGap = visibleChars.length > 1
            ? Math.min(4, Math.max(0, (targetWidth - baseWidth) / gapCount))
            : 0
        const totalWidth = baseWidth + extraGap * Math.max(0, visibleChars.length - 1)

        const metrics = ctx.measureText(tokens.join('') || 'WA756')
        const ascent = metrics.actualBoundingBoxAscent || 72
        const descent = metrics.actualBoundingBoxDescent || 0
        // Subtle organic depot-applied sticker alignment drift (tends slightly left/right or up/down)
        const textBiasX = (Math.random() - 0.5) * 18
        const textBiasY = (Math.random() - 0.5) * 5
        const baselineY = canvasH * 0.5 + (ascent - descent) * 0.5 + textBiasY

        let cursorX = (canvasW - totalWidth) * 0.5 + textBiasX
        let seenVisible = 0
        for (const entry of charEntries) {
            if (entry.isSpace) {
                cursorX += entry.width
            } else {
                if (seenVisible > 0) cursorX += extraGap
                const charJitterX = (Math.random() - 0.5) * 2
                const charJitterY = (Math.random() - 0.5) * 1.6
                const charTilt = (Math.random() - 0.5) * 0.014
                ctx.save()
                ctx.translate(cursorX + entry.width * 0.5 + charJitterX, baselineY + charJitterY)
                ctx.rotate(charTilt)
                ctx.fillText(entry.ch, -entry.width * 0.5, 0)
                ctx.restore()
                cursorX += entry.width
                seenVisible += 1
            }
        }
        ctx.restore()

        return finalizeTexture(canvas)
    }

    const canvas = makeCanvas(256, 68)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 256, 68)

    drawRoundedRectPath(ctx, 4, 4, 248, 60, 5)
    ctx.fillStyle = '#f4f6f8'
    ctx.fill()

    ctx.fillStyle = '#8b1626'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 44px "Bahnschrift", Arial, sans-serif'
    ctx.fillText(plateText, 128, 36)

    return finalizeTexture(canvas)
}

/**
 * Generates the glowing red rectangular indicator lamp lens mounted to the right
 * of the upper-deck LED dot-matrix screen, with bright radial incandescent center core.
 */
export const createRedIndicatorLampTexture = () => {
    const canvas = makeCanvas(192, 96)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 192, 96)

    // Rounded crimson housing outer lens
    drawRoundedRectPath(ctx, 4, 4, 184, 88, 22)
    const outerGrad = ctx.createRadialGradient(96, 48, 8, 96, 48, 96)
    outerGrad.addColorStop(0, '#ff4d4d')
    outerGrad.addColorStop(0.42, '#ef1f26')
    outerGrad.addColorStop(0.78, '#b9121a')
    outerGrad.addColorStop(1, '#7f0c12')
    ctx.fillStyle = outerGrad
    ctx.fill()

    ctx.strokeStyle = 'rgba(255, 196, 196, 0.55)'
    ctx.lineWidth = 3
    ctx.stroke()

    // Glowing diamond-radial incandescent hot-spot core in center
    const coreGrad = ctx.createRadialGradient(96, 48, 2, 96, 48, 34)
    coreGrad.addColorStop(0, '#fffce8')
    coreGrad.addColorStop(0.32, '#ffd199')
    coreGrad.addColorStop(0.68, 'rgba(255, 68, 56, 0.72)')
    coreGrad.addColorStop(1, 'rgba(220, 38, 38, 0)')
    ctx.fillStyle = coreGrad
    ctx.beginPath()
    ctx.ellipse(96, 48, 36, 26, 0, 0, Math.PI * 2)
    ctx.fill()

    // Crisp glossy upper acrylic lip highlight
    drawRoundedRectPath(ctx, 22, 11, 148, 12, 6)
    ctx.fillStyle = 'rgba(255, 232, 232, 0.28)'
    ctx.fill()

    return finalizeTexture(canvas)
}

/**
 * Generates subtle curved overhead ceiling light reflections for the glossy
 * black upper-deck stop display bezel & glossy ceiling brow above it.
 */
export const createUpperPodGlossSheenTexture = () => {
    const canvas = makeCanvas(512, 160)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 512, 160)

    const topSheen = ctx.createLinearGradient(0, 0, 0, 110)
    topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)')
    topSheen.addColorStop(0.28, 'rgba(235, 243, 252, 0.11)')
    topSheen.addColorStop(0.65, 'rgba(255, 255, 255, 0.02)')
    topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = topSheen
    ctx.fillRect(0, 0, 512, 110)

    // Subtle soft side-lamp specular arcs mirroring the twin white LED ceiling diffusers
    for (const cx of [74, 438]) {
        const g = ctx.createRadialGradient(cx, 18, 4, cx, 24, 96)
        g.addColorStop(0, 'rgba(255, 255, 255, 0.22)')
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - 100, 0, 200, 120)
    }

    return finalizeTexture(canvas)
}

export const createVandalismPlaqueTexture = () => {
    const canvas = makeCanvas(512, 96)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#b91c1c'
    ctx.lineWidth = 8
    ctx.strokeRect(6, 6, 500, 84)

    ctx.fillStyle = '#dc2626'
    ctx.beginPath()
    ctx.moveTo(48, 22)
    ctx.lineTo(74, 72)
    ctx.lineTo(22, 72)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 28px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('!', 48, 66)

    ctx.fillStyle = '#991b1b'
    ctx.font = '700 30px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('毀壞巴士乃刑事罪行', 278, 46)
    ctx.fillStyle = '#1f2937'
    ctx.font = '700 17px Arial, sans-serif'
    ctx.fillText('Bus vandalism is a criminal offence', 278, 74)

    return finalizeTexture(canvas)
}

export const createUpperDeckSeatStickerTexture = () => {
    const canvas = makeCanvas(360, 170)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#e5e8ec'
    ctx.fillRect(0, 0, 360, 170)

    // Subtle top sponsor/info header bar (matching the upper-deck seatback notice stickers)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(10, 10, 340, 150)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 3
    ctx.strokeRect(10, 10, 340, 150)

    // Small circular icon accents on top-left
    ctx.fillStyle = '#b91c1c'
    ctx.beginPath()
    ctx.arc(36, 34, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.arc(68, 34, 11, 0, Math.PI * 2)
    ctx.fill()

    // Chinese & English community info copy
    ctx.fillStyle = '#1e293b'
    ctx.font = '700 22px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('九巴乘客安全資訊', 100, 72)
    ctx.fillStyle = '#475569'
    ctx.font = '600 14px Arial, sans-serif'
    ctx.fillText('KMB Passenger Safety · Heartbeat of the City', 28, 102)
    ctx.fillStyle = '#15803d'
    ctx.font = '700 16px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText('請緊握扶手 · 扣上安全帶', 28, 134)

    // Compact QR code block on bottom-right
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(284, 88, 52, 52)
    ctx.fillStyle = '#0f172a'
    for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
            if ((r + c) % 2 === 0 || (r === 0 && c < 3)) {
                ctx.fillRect(290 + c * 8, 94 + r * 8, 6, 6)
            }
        }
    }

    return finalizeTexture(canvas)
}

/**
 * Generates the Hong Kong bus terminus & passing red KMB double-decker exterior panorama
 * seen through the upper-deck front windscreen in the VK 7596 reference photo.
 */
const drawExteriorWhiteDotMatrixSign = (ctx, x, y, w, h, { routeDigits, routeSuffix, destZh, destEn, isLight }) => {
    ctx.save()

    // Matte-black LED destination board backing
    ctx.fillStyle = '#07090d'
    ctx.fillRect(x, y, w, h)

    // Subtle unlit LED matrix dot grid across the dark board
    ctx.fillStyle = isLight ? 'rgba(72, 78, 88, 0.42)' : 'rgba(56, 62, 72, 0.48)'
    const pitch = 2.5
    for (let gy = y + 2; gy < y + h - 1; gy += pitch) {
        for (let gx = x + 2; gx < x + w - 1; gx += pitch) {
            ctx.fillRect(gx, gy, 1.2, 1.2)
        }
    }

    // Crisp un-scaled bright white LED text matching KMB layout (large route left, stacked ZH/EN right)
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = isLight ? 'rgba(225, 240, 255, 0.45)' : 'rgba(220, 238, 255, 0.75)'
    ctx.shadowBlur = isLight ? 2 : 3.5
    ctx.textBaseline = 'alphabetic'

    // Left column: large full-height route digits + slightly shorter bottom-aligned suffix letter
    ctx.textAlign = 'left'
    ctx.font = '700 28px "Bahnschrift", "Arial Narrow", Arial, sans-serif'
    ctx.fillText(routeDigits, x + 7, y + h - 7)
    const digitsWidth = ctx.measureText(routeDigits).width
    if (routeSuffix) {
        ctx.font = '700 21px "Bahnschrift", "Arial Narrow", Arial, sans-serif'
        ctx.fillText(routeSuffix, x + 8 + digitsWidth, y + h - 7)
    }

    // Right column: top spaced Traditional Chinese destination + bottom all-caps English destination
    const rightLeft = x + 64
    const rightCenter = rightLeft + (x + w - 4 - rightLeft) * 0.5
    ctx.textAlign = 'center'
    ctx.font = '700 17px "Noto Sans HK", "Microsoft JhengHei", sans-serif'
    ctx.fillText(destZh, rightCenter, y + 19)

    ctx.font = '700 10.5px "Bahnschrift", "Arial Narrow", Arial, sans-serif'
    ctx.fillText(destEn, rightCenter, y + h - 7)

    // Fine dark PCB dot-matrix mask lines to break text cleanly into discrete white LED dots
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(7, 9, 13, 0.56)'
    for (let gx = x; gx < x + w; gx += pitch) {
        ctx.fillRect(gx, y, 0.9, h)
    }
    for (let gy = y; gy < y + h; gy += pitch) {
        ctx.fillRect(x, gy, w, 0.9)
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
    ctx.restore()
}

export const createUpperDeckFrontExteriorTexture = (isLight = false) => {
    const canvas = getOrCreateThemeCanvas(`upper-front:${isLight ? 'light' : 'dark'}`, 1024, 512, (ctx) => {
        if (isLight) {
            // Sunlit Hong Kong bus terminus concrete facade & greenery on left, red KMB bus ahead-right
            const sky = ctx.createLinearGradient(0, 0, 0, 512)
            sky.addColorStop(0, '#dce7f2')
            sky.addColorStop(0.5, '#edeae2')
            sky.addColorStop(1, '#a8adb3')
            ctx.fillStyle = sky
            ctx.fillRect(0, 0, 1024, 512)

            // Concrete terminus columns & warm beige wall on left
            ctx.fillStyle = '#dfd9ce'
            ctx.fillRect(0, 0, 440, 390)
            ctx.fillStyle = '#c8c1b5'
            ctx.fillRect(18, 0, 74, 390)
            ctx.fillRect(245, 0, 62, 390)

            // Lush green hillside trees peeking through center-left gap
            const greens = ['#4e7a3b', '#629448', '#3e662e', '#76a858']
            for (let i = 0; i < 16; i++) {
                ctx.fillStyle = greens[i % greens.length]
                ctx.beginPath()
                ctx.arc(360 + (i % 5) * 32, 110 + Math.floor(i / 5) * 44, 38, 0, Math.PI * 2)
                ctx.fill()
            }

            // Iconic KMB City-Red double-decker bus parked directly ahead on the right (matching photo!)
            const bx = 528
            const by = 112
            const bw = 228
            const bh = 286
            ctx.fillStyle = '#b91c26'
            ctx.fillRect(bx, by, bw, bh)

            // Upper deck windscreen of the KMB bus ahead
            ctx.fillStyle = '#182028'
            ctx.fillRect(bx + 14, by + 16, bw - 28, 92)

            // White dot-matrix exterior LED destination sign ("29M  新 蒲 崗 / SAN PO KONG")
            drawExteriorWhiteDotMatrixSign(ctx, bx + 18, by + 114, bw - 36, 40, {
                routeDigits: '29',
                routeSuffix: 'M',
                destZh: '新 蒲 崗',
                destEn: 'SAN PO KONG',
                isLight: true,
            })

            // Silver heartbeat ribbon & lower windscreen
            ctx.fillStyle = '#e2e8f0'
            ctx.fillRect(bx, by + 164, bw, 12)
            ctx.fillStyle = '#1e2530'
            ctx.fillRect(bx + 16, by + 186, bw - 32, 74)
        } else {
            // Hong Kong nighttime urban terminus & illuminated bus ahead
            const night = ctx.createLinearGradient(0, 0, 0, 512)
            night.addColorStop(0, '#050914')
            night.addColorStop(0.55, '#0c1528')
            night.addColorStop(1, '#090d16')
            ctx.fillStyle = night
            ctx.fillRect(0, 0, 1024, 512)

            // Distant apartment window lights
            ctx.fillStyle = 'rgba(253, 230, 138, 0.28)'
            for (let x = 40; x < 960; x += 120) {
                for (let y = 50; y < 250; y += 22) {
                    if ((x + y) % 3 !== 0) ctx.fillRect(x, y, 8, 10)
                }
            }

            // Illuminated red bus ahead at night
            ctx.fillStyle = '#69121a'
            ctx.fillRect(528, 118, 228, 278)

            // White dot-matrix exterior LED destination sign ("29M  新 蒲 崗 / SAN PO KONG")
            drawExteriorWhiteDotMatrixSign(ctx, 546, 226, 192, 38, {
                routeDigits: '29',
                routeSuffix: 'M',
                destZh: '新 蒲 崗',
                destEn: 'SAN PO KONG',
                isLight: false,
            })
        }
    })

    return finalizeTexture(canvas)
}

/**
 * Generates the glowing KMB Enviro500 MMC driver cockpit instrument cluster texture:
 * illuminated cyan-blue speedometer & tachometer rings, central digital info display,
 * crisp green/amber/blue indicator telltales, and backlit lower rocker switches.
 */
export const createDriverDashboardTexture = () => {
    const canvas = makeCanvas(512, 192)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#070b12'
    ctx.fillRect(0, 0, 512, 192)

    // Recessed instrument binnacle glow backdrop
    const panelGrad = ctx.createLinearGradient(0, 12, 0, 180)
    panelGrad.addColorStop(0, '#0c1628')
    panelGrad.addColorStop(0.55, '#08101e')
    panelGrad.addColorStop(1, '#05080f')
    drawRoundedRectPath(ctx, 10, 10, 492, 172, 18)
    ctx.fillStyle = panelGrad
    ctx.fill()
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
    ctx.lineWidth = 2.5
    ctx.stroke()

    // Twin glowing circular analog gauges (Speedometer left, Tachometer right)
    for (const [cx, label, value, needleAngle] of [
        [114, 'KM/H', '42', -0.45],
        [398, 'RPM', '1.4', -0.95],
    ]) {
        const cy = 92
        const r = 56
        const dialBg = ctx.createRadialGradient(cx, cy, 8, cx, cy, r)
        dialBg.addColorStop(0, '#102446')
        dialBg.addColorStop(0.75, '#091529')
        dialBg.addColorStop(1, '#050b16')
        ctx.fillStyle = dialBg
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = '#38bdf8'
        ctx.lineWidth = 3.5
        ctx.beginPath()
        ctx.arc(cx, cy, r - 4, Math.PI * 0.78, Math.PI * 2.22)
        ctx.stroke()

        // Tick marks
        ctx.strokeStyle = '#bae6fd'
        ctx.lineWidth = 2
        for (let t = 0; t <= 10; t++) {
            const ang = Math.PI * 0.78 + (t / 10) * Math.PI * 1.44
            ctx.beginPath()
            ctx.moveTo(cx + Math.cos(ang) * (r - 14), cy + Math.sin(ang) * (r - 14))
            ctx.lineTo(cx + Math.cos(ang) * (r - 6), cy + Math.sin(ang) * (r - 6))
            ctx.stroke()
        }

        // Glowing red-orange needle
        ctx.strokeStyle = '#fb7185'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(needleAngle) * (r - 16), cy + Math.sin(needleAngle) * (r - 16))
        ctx.stroke()

        ctx.fillStyle = '#e0f2fe'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = '700 22px "Bahnschrift", Arial, sans-serif'
        ctx.fillText(value, cx, cy + 20)
        ctx.fillStyle = '#7dd3fc'
        ctx.font = '600 10px Arial, sans-serif'
        ctx.fillText(label, cx, cy + 38)
    }

    // Center glowing blue-white digital LCD telemetry screen
    drawRoundedRectPath(ctx, 190, 32, 132, 92, 8)
    const lcdGrad = ctx.createLinearGradient(190, 32, 190, 124)
    lcdGrad.addColorStop(0, '#1d4ed8')
    lcdGrad.addColorStop(1, '#0f2862')
    ctx.fillStyle = lcdGrad
    ctx.fill()
    ctx.strokeStyle = '#60a5fa'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#eff6ff'
    ctx.textAlign = 'center'
    ctx.font = '700 16px "Bahnschrift", Arial, sans-serif'
    ctx.fillText('D  ·  AIR OK', 256, 62)
    ctx.fillStyle = '#93c5fd'
    ctx.font = '600 12px Arial, sans-serif'
    ctx.fillText('DOOR CLOSED', 256, 86)
    ctx.fillStyle = '#4ade80'
    ctx.font = '700 13px Arial, sans-serif'
    ctx.fillText('STOP READY', 256, 108)

    // Lower illuminated switch indicators (green, blue, cyan, amber)
    const switchColors = ['#22c55e', '#38bdf8', '#3b82f6', '#22c55e', '#f59e0b', '#38bdf8']
    switchColors.forEach((col, i) => {
        const sx = 192 + i * 22
        ctx.fillStyle = col
        ctx.fillRect(sx, 142, 14, 16)
    })

    return finalizeTexture(canvas)
}

/**
 * Generates the bright cyan-white upper cockpit CCTV / route telemetry display mounted above
 * the right driver dash (visible behind the steering wheel in the front-bay reference photo).
 */
export const createCockpitScreenTexture = () => {
    const canvas = makeCanvas(256, 160)
    const ctx = canvas.getContext('2d')

    const bg = ctx.createLinearGradient(0, 0, 256, 160)
    bg.addColorStop(0, '#dbeafe')
    bg.addColorStop(0.55, '#93c5fd')
    bg.addColorStop(1, '#3b82f6')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 256, 160)

    // Split quad-camera CCTV & route monitor grid
    ctx.strokeStyle = '#1e3a8a'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 244, 148)
    ctx.beginPath()
    ctx.moveTo(128, 6)
    ctx.lineTo(128, 154)
    ctx.moveTo(6, 80)
    ctx.lineTo(250, 80)
    ctx.stroke()

    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)'
    ctx.fillRect(10, 10, 56, 18)
    ctx.fillRect(132, 10, 56, 18)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 11px Arial, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('CAM 1', 16, 19)
    ctx.fillText('UPPER', 138, 19)

    return finalizeTexture(canvas)
}

/**
 * Generates the driver-side blue-lit electronic fare / Octopus controller screen
 * mounted on the cockpit console right behind the front fare box.
 */
export const createDriverFareControllerTexture = (fullFare = '10.2') => {
    const canvas = makeCanvas(192, 128)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#141923'
    ctx.fillRect(0, 0, 192, 128)

    drawRoundedRectPath(ctx, 12, 12, 112, 68, 6)
    const lcd = ctx.createLinearGradient(12, 12, 12, 80)
    lcd.addColorStop(0, '#38bdf8')
    lcd.addColorStop(1, '#1d4ed8')
    ctx.fillStyle = lcd
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 24px "Bahnschrift", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`$${fullFare}`, 68, 40)
    ctx.font = '600 11px Arial, sans-serif'
    ctx.fillStyle = '#e0f2fe'
    ctx.fillText('KMB FARE', 68, 64)

    // Compact keypad dots on right
    ctx.fillStyle = '#cbd5e1'
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
            ctx.fillRect(136 + c * 15, 16 + r * 22, 10, 14)
        }
    }

    return finalizeTexture(canvas)
}

/**
 * Generates the translucent alarm-red ribbed polycarbonate lens texture for the
 * pill-shaped stop-bell indicator light at the bottom-center of the lower-deck LED shell,
 * preserving visible internal mechanical detail (reflector cup, left socket clip, Fresnel ribs).
 */
export const createLowerStopBellLampTexture = () => {
    const canvas = makeCanvas(256, 128)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 256, 128)

    // Outer dark rubber bezel gasket framing the pill lens
    drawRoundedRectPath(ctx, 4, 8, 248, 112, 56)
    ctx.fillStyle = 'rgba(20, 4, 4, 0.92)'
    ctx.fill()

    // Deep saturated blood-red translucent polycarbonate lens body
    drawRoundedRectPath(ctx, 12, 16, 232, 96, 48)
    const lensGrad = ctx.createRadialGradient(148, 64, 10, 128, 64, 118)
    lensGrad.addColorStop(0, 'rgba(195, 8, 12, 0.78)')
    lensGrad.addColorStop(0.45, 'rgba(155, 4, 8, 0.84)')
    lensGrad.addColorStop(0.82, 'rgba(110, 0, 4, 0.9)')
    lensGrad.addColorStop(1, 'rgba(68, 0, 3, 0.95)')
    ctx.fillStyle = lensGrad
    ctx.fill()

    // Clip internal mechanical silhouettes & Fresnel optic ribs inside the pill lens
    ctx.save()
    drawRoundedRectPath(ctx, 14, 18, 228, 92, 46)
    ctx.clip()

    // Left-side internal metal socket clamp, contact strip & screw lug seen through the red lens
    ctx.fillStyle = 'rgba(34, 3, 4, 0.66)'
    drawRoundedRectPath(ctx, 34, 40, 62, 48, 12)
    ctx.fill()
    ctx.strokeStyle = 'rgba(180, 40, 44, 0.42)'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.fillStyle = 'rgba(92, 10, 14, 0.58)'
    ctx.beginPath()
    ctx.arc(64, 64, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(196, 56, 58, 0.48)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Horizontal internal busbar / wiring bridge connecting left socket to right bulb housing
    ctx.fillStyle = 'rgba(42, 4, 6, 0.56)'
    ctx.fillRect(88, 56, 44, 16)

    // Right-center circular parabolic reflector cup & filament/LED emitter ring
    ctx.strokeStyle = 'rgba(204, 64, 60, 0.54)'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.arc(154, 64, 28, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(72, 4, 6, 0.72)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(154, 64, 21, 0, Math.PI * 2)
    ctx.stroke()

    // Central bulb filament hot-spot inside right reflector cup
    const bulbCore = ctx.createRadialGradient(154, 64, 2, 154, 64, 22)
    bulbCore.addColorStop(0, 'rgba(220, 22, 26, 0.88)')
    bulbCore.addColorStop(0.32, 'rgba(182, 10, 14, 0.74)')
    bulbCore.addColorStop(0.7, 'rgba(130, 0, 6, 0.4)')
    bulbCore.addColorStop(1, 'rgba(100, 0, 4, 0)')
    ctx.fillStyle = bulbCore
    ctx.beginPath()
    ctx.arc(154, 64, 22, 0, Math.PI * 2)
    ctx.fill()

    // Vertical molded Fresnel prismatic lens ribs across the curved polycarbonate cover
    for (let x = 22; x < 236; x += 9) {
        ctx.fillStyle = 'rgba(175, 22, 28, 0.16)'
        ctx.fillRect(x, 16, 2.5, 96)
        ctx.fillStyle = 'rgba(42, 0, 2, 0.28)'
        ctx.fillRect(x + 3.5, 16, 2, 96)
    }

    // Subtle curved top acrylic sheen tinted crimson so it doesn't wash out the red
    drawRoundedRectPath(ctx, 28, 22, 200, 14, 7)
    ctx.fillStyle = 'rgba(180, 28, 34, 0.16)'
    ctx.fill()

    ctx.restore()

    // Inner deep crimson rim bevel
    drawRoundedRectPath(ctx, 13, 17, 230, 94, 47)
    ctx.strokeStyle = 'rgba(175, 22, 28, 0.55)'
    ctx.lineWidth = 2.5
    ctx.stroke()

    return finalizeTexture(canvas)
}

/**
 * Generates a soft feathered deep blood-red radial glow sprite contained inside the
 * lower-deck overhead stop-bell indicator shell when passengers ring the bell.
 */
export const createRedGlowHaloTexture = () => {
    const canvas = makeCanvas(128, 128)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 128, 128)

    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(190, 10, 14, 0.92)')
    g.addColorStop(0.32, 'rgba(145, 4, 8, 0.62)')
    g.addColorStop(0.68, 'rgba(98, 0, 4, 0.22)')
    g.addColorStop(1, 'rgba(75, 0, 2, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)

    return finalizeTexture(canvas)
}

/**
 * Generates the molded cool light-grey fiberglass side destination sign box (電牌箱)
 * mounted along the lower-deck left window ledge, with chamfered perimeter bevel,
 * shallow embossed horizontal recess groove, and recessed Phillips mounting screws.
 */
export const createSideSignBoxTexture = () => {
    const w = 1024
    const h = 256
    const canvas = makeCanvas(w, h)
    const ctx = canvas.getContext('2d')

    // Satin molded fiberglass cool-grey/off-white base gradient
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h)
    baseGrad.addColorStop(0, '#dfe4e8')
    baseGrad.addColorStop(0.18, '#d6dce1')
    baseGrad.addColorStop(0.82, '#cbd1d7')
    baseGrad.addColorStop(1, '#bcc3ca')
    ctx.fillStyle = baseGrad
    ctx.fillRect(0, 0, w, h)

    // Subtle horizontal molded shading near left/right chamfered ends
    const endShadeL = ctx.createLinearGradient(0, 0, 26, 0)
    endShadeL.addColorStop(0, 'rgba(130, 140, 150, 0.34)')
    endShadeL.addColorStop(0.45, 'rgba(245, 248, 252, 0.22)')
    endShadeL.addColorStop(1, 'rgba(245, 248, 252, 0)')
    ctx.fillStyle = endShadeL
    ctx.fillRect(0, 0, 26, h)

    const endShadeR = ctx.createLinearGradient(w, 0, w - 26, 0)
    endShadeR.addColorStop(0, 'rgba(120, 130, 140, 0.36)')
    endShadeR.addColorStop(0.45, 'rgba(245, 248, 252, 0.18)')
    endShadeR.addColorStop(1, 'rgba(245, 248, 252, 0)')
    ctx.fillStyle = endShadeR
    ctx.fillRect(w - 26, 0, 26, h)

    // Subtle top bevel highlight & bottom lip shadow
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.fillRect(0, 0, w, 7)
    ctx.fillStyle = 'rgba(110, 118, 128, 0.28)'
    ctx.fillRect(0, 7, w, 2)
    ctx.fillStyle = 'rgba(95, 102, 112, 0.42)'
    ctx.fillRect(0, h - 6, w, 6)

    // Subtle molded plastic micro-grain
    for (let i = 0; i < 420; i++) {
        const gx = (i * 197) % w
        const gy = (i * 89) % h
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(90,98,108,0.06)'
        ctx.fillRect(gx, gy, 2, 2)
    }

    // Shallow embossed horizontal rounded-rectangle groove across the middle of the panel
    const gx = 92
    const gy = 104
    const gw = w - 184
    const gh = 54
    const gr = 12

    // Outer recessed bevel shadow (top/left)
    ctx.save()
    drawRoundedRectPath(ctx, gx, gy, gw, gh, gr)
    const grooveGrad = ctx.createLinearGradient(0, gy, 0, gy + gh)
    grooveGrad.addColorStop(0, '#c2c9d0')
    grooveGrad.addColorStop(0.24, '#cdd3d9')
    grooveGrad.addColorStop(0.78, '#d4dadf')
    grooveGrad.addColorStop(1, '#dce1e6')
    ctx.fillStyle = grooveGrad
    ctx.fill()
    ctx.clip()

    // Crisp recessed top & left inner wall shadow
    drawRoundedRectPath(ctx, gx + 1, gy + 1, gw - 2, gh - 2, gr - 1)
    ctx.strokeStyle = 'rgba(118, 126, 136, 0.58)'
    ctx.lineWidth = 3.5
    ctx.stroke()

    // Soft bright inner shadow offset upward so bottom lip catches ceiling light
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.lineWidth = 3
    drawRoundedRectPath(ctx, gx - 1, gy - 2, gw + 2, gh, gr)
    ctx.stroke()
    ctx.restore()

    // Subtle crisp lower bevel rim highlight just outside the bottom of the embossed slot
    drawRoundedRectPath(ctx, gx, gy + 1, gw, gh, gr)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Recessed silver Phillips-head mounting screws (matching photo: left column + front column)
    const drawPhillipsScrew = (sx, sy) => {
        // Dark countersunk hole shadow
        ctx.fillStyle = 'rgba(62, 68, 76, 0.68)'
        ctx.beginPath()
        ctx.arc(sx, sy, 9.5, 0, Math.PI * 2)
        ctx.fill()

        // Slight light lip on lower countersink rim
        ctx.strokeStyle = 'rgba(245, 248, 252, 0.55)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(sx, sy, 9.8, 0.25, Math.PI - 0.25)
        ctx.stroke()

        // Brushed silver dome head
        const headGrad = ctx.createRadialGradient(sx - 2, sy - 2, 1, sx, sy, 7.5)
        headGrad.addColorStop(0, '#eef2f6')
        headGrad.addColorStop(0.6, '#b8c0c8')
        headGrad.addColorStop(1, '#687078')
        ctx.fillStyle = headGrad
        ctx.beginPath()
        ctx.arc(sx, sy, 7.2, 0, Math.PI * 2)
        ctx.fill()

        // Phillips cross (+) recess
        ctx.strokeStyle = 'rgba(38, 42, 48, 0.88)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(sx - 4.2, sy)
        ctx.lineTo(sx + 4.2, sy)
        ctx.moveTo(sx, sy - 4.2)
        ctx.lineTo(sx, sy + 4.2)
        ctx.stroke()
    }

    drawPhillipsScrew(52, 48)
    drawPhillipsScrew(52, h - 48)
    drawPhillipsScrew(w - 52, 48)
    drawPhillipsScrew(w - 52, h - 48)

    return finalizeTexture(canvas)
}

/**
 * Generates the vertical white/red KMB door-post safety sticker ("緊握扶手" / Hold Handrail)
 * mounted on the silver rotary door actuator column of the lower-deck entrance door.
 */
export const createDoorPostStickerTexture = () => {
    const canvas = makeCanvas(64, 256)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, 64, 256)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, 62, 254)

    // Red warning triangle/header badge at top
    ctx.fillStyle = '#b91c1c'
    ctx.fillRect(6, 8, 52, 42)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(32, 14)
    ctx.lineTo(48, 42)
    ctx.lineTo(16, 42)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#b91c1c'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('!', 32, 33)

    // Vertical Traditional Chinese warning text
    ctx.fillStyle = '#1e293b'
    ctx.font = 'bold 26px "Noto Sans TC", "Microsoft JhengHei", sans-serif'
    const chars = ['緊', '握', '扶', '手']
    chars.forEach((ch, idx) => {
        ctx.fillText(ch, 32, 74 + idx * 32)
    })

    // Small red divider & English label
    ctx.fillStyle = '#b91c1c'
    ctx.fillRect(10, 198, 44, 3)
    ctx.fillStyle = '#334155'
    ctx.font = 'bold 10px sans-serif'
    ctx.fillText('HOLD', 32, 216)
    ctx.fillText('HANDRAIL', 32, 232)

    return finalizeTexture(canvas)
}

/**
 * Generates the horizontal black wheelchair-bay stop bell button faceplate clamped onto
 * the lower-left yellow handrail, featuring the blue wheelchair accessibility icon and
 * flanking silver mounting rivets (matching KMB ATENU wheelchair bay photo).
 */
export const createWheelchairBellTexture = () => {
    const canvas = makeCanvas(128, 64)
    const ctx = canvas.getContext('2d')

    // Matte-black molded clamp body
    ctx.fillStyle = '#14171c'
    ctx.fillRect(0, 0, 128, 64)

    // Subtle top/bottom bevel highlight on black housing
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fillRect(0, 2, 128, 4)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
    ctx.fillRect(0, 58, 128, 6)

    // Blue square wheelchair stop button in center
    drawRoundedRectPath(ctx, 42, 10, 44, 44, 6)
    const btnGrad = ctx.createLinearGradient(42, 10, 42, 54)
    btnGrad.addColorStop(0, '#2563eb')
    btnGrad.addColorStop(1, '#1d4ed8')
    ctx.fillStyle = btnGrad
    ctx.fill()
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.5)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Crisp white wheelchair pictogram
    ctx.strokeStyle = '#ffffff'
    ctx.fillStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // Head
    ctx.beginPath()
    ctx.arc(62, 20, 3, 0, Math.PI * 2)
    ctx.fill()
    // Back, seat & leg
    ctx.beginPath()
    ctx.moveTo(62, 24)
    ctx.lineTo(62, 34)
    ctx.lineTo(71, 34)
    ctx.lineTo(74, 43)
    ctx.stroke()
    // Wheel arc
    ctx.beginPath()
    ctx.arc(61, 39, 7.5, 0.35, Math.PI * 1.45)
    ctx.stroke()

    // Flanking metallic silver screw rivets on left & right of black clamp
    for (const rx of [16, 112]) {
        ctx.fillStyle = '#d1d5db'
        ctx.beginPath()
        ctx.arc(rx, 32, 3.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#4b5563'
        ctx.beginPath()
        ctx.arc(rx, 32, 1.6, 0, Math.PI * 2)
        ctx.fill()
    }

    return finalizeTexture(canvas)
}
