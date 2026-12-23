import * as THREE from 'three'
import { CABIN_DIMENSIONS } from './busCompartmentProjection'
import {
    createAirVentGrilleTexture,
    createCabNoticeStripTexture,
    createCeilingHatchTexture,
    createCockpitScreenTexture,
    createDoorPostStickerTexture,
    createDriverDashboardTexture,
    createDriverFareControllerTexture,
    createEpaymentReaderTexture,
    createEpaymentTopSignTexture,
    createExitSignTexture,
    createExteriorStreetTexture,
    createFleetStickerTexture,
    createLeftGreenSignTexture,
    createLeftRedWarningTexture,
    createLedDotMatrixDisplay,
    createOctopusReaderTexture,
    createRearviewMirrorTexture,
    createRedIndicatorLampTexture,
    createSeatbackStickerTexture,
    createSideSignBoxTexture,
    createStopBellFaceTexture,
    createTransitFloorTexture,
    createVogelSeatCushionTexture,
    createWheelchairBellTexture,
    createWoodGrainTexture,
} from './busCompartmentTextures'

/**
 * Calibration constants for the authentic upper-left lower-deck 3D TV monitor
 * (mounted above the red wheelchair backrest, framed clearly from the fronter aisle view).
 */
export const TV_MOUNT_CONFIG = {
    position: { x: -0.81, y: 0.35, z: -3.45 },
    rotationY: 0.44,  // Angled ~25 deg inward toward the center aisle
    rotationX: 0.03,  // Slight natural downward viewing tilt
    bezelWidth: 0.88,
    bezelHeight: 0.54,
    screenWidth: 0.74,  // Exact 5:3 active LCD window matching 800x480 normal MainDisplayPanel
    screenHeight: 0.444,
    virtualWidth: 800,
    virtualHeight: 480,
}

// Authentic KMB mustard-yellow grab pole color (unified with upper-deck handrail) & bright yellow strap color
export const ATENU_POLE_COLOR = 0xe3b33a
export const ATENU_STRAP_COLOR = 0xe8bc24

const createRoundedBezelShape = (w, h, rTop = 0.035, rBot = 0.085) => {
    const hw = w * 0.5
    const hh = h * 0.5
    const shape = new THREE.Shape()
    shape.moveTo(-hw + rTop, hh)
    shape.lineTo(hw - rTop, hh)
    shape.quadraticCurveTo(hw, hh, hw, hh - rTop)
    shape.lineTo(hw, -hh + rBot)
    shape.quadraticCurveTo(hw, -hh, hw - rBot, -hh)
    shape.lineTo(-hw + rBot, -hh)
    shape.quadraticCurveTo(-hw, -hh, -hw, -hh + rBot)
    shape.lineTo(-hw, hh - rTop)
    shape.quadraticCurveTo(-hw, hh, -hw + rTop, hh)
    return shape
}

/**
 * Creates the wide sculpted rounded-trapezoid glossy-black shell profile for the
 * lower-deck overhead LED dot-matrix sign (wider top, gently tapered curved bottom corners).
 */
const createLowerLedPodShape = (w, h) => {
    const hw = w * 0.5
    const hh = h * 0.5
    const topR = Math.min(0.038, h * 0.16)
    const botInset = w * 0.075
    const botR = Math.min(0.085, h * 0.36)
    const shape = new THREE.Shape()
    shape.moveTo(-hw + topR, hh)
    shape.lineTo(hw - topR, hh)
    shape.quadraticCurveTo(hw, hh, hw, hh - topR)
    shape.lineTo(hw - botInset * 0.35, -hh + botR)
    shape.quadraticCurveTo(hw - botInset, -hh, hw - botInset - botR, -hh)
    shape.lineTo(-hw + botInset + botR, -hh)
    shape.quadraticCurveTo(-hw + botInset, -hh, -hw + botInset * 0.35, -hh + botR)
    shape.lineTo(-hw, hh - topR)
    shape.quadraticCurveTo(-hw, hh, -hw + topR, hh)
    shape.closePath()
    return shape
}

const createOctopusSteppedShape = (w, h) => {
    const l = -w * 0.49
    const rTop = w * 0.49
    const rBot = w * 0.333
    const t = h * 0.49
    const b = -h * 0.49
    const stepY = -h * 0.156
    const r = Math.min(w, h) * 0.068
    const shape = new THREE.Shape()
    shape.moveTo(l + r, t)
    shape.lineTo(rTop - r * 1.3, t)
    shape.quadraticCurveTo(rTop - r * 0.2, t, rTop, t - r * 1.4)
    shape.lineTo(rTop, stepY + r)
    shape.quadraticCurveTo(rTop, stepY, rTop - r, stepY)
    shape.lineTo(rBot + r, stepY)
    shape.quadraticCurveTo(rBot, stepY, rBot, stepY - r)
    shape.lineTo(rBot, b + r)
    shape.quadraticCurveTo(rBot, b, rBot - r, b)
    shape.lineTo(l + r, b)
    shape.quadraticCurveTo(l, b, l, b + r)
    shape.lineTo(l, t - r)
    shape.quadraticCurveTo(l, t, l + r, t)
    return shape
}

const createMoldedHandStrapShape = () => {
    const outer = new THREE.Shape()
    // Bottom flat grip bar & rounded corners tapering to a wide rounded apex crown (matching KMB handle photo)
    outer.moveTo(-0.046, -0.056)
    outer.lineTo(0.046, -0.056)
    outer.quadraticCurveTo(0.066, -0.056, 0.063, -0.036)
    outer.bezierCurveTo(0.056, 0.004, 0.042, 0.042, 0.024, 0.056)
    outer.quadraticCurveTo(0, 0.067, -0.024, 0.056)
    outer.bezierCurveTo(-0.042, 0.042, -0.056, 0.004, -0.063, -0.036)
    outer.quadraticCurveTo(-0.066, -0.056, -0.046, -0.056)

    const hole = new THREE.Path()
    hole.moveTo(-0.036, -0.041)
    hole.lineTo(0.036, -0.041)
    hole.quadraticCurveTo(0.048, -0.041, 0.046, -0.028)
    hole.bezierCurveTo(0.04, 0.0, 0.026, 0.024, 0.012, 0.029)
    hole.quadraticCurveTo(0, 0.033, -0.012, 0.029)
    hole.bezierCurveTo(-0.026, 0.024, -0.04, 0.0, -0.046, -0.028)
    hole.quadraticCurveTo(-0.048, -0.041, -0.036, -0.041)
    outer.holes.push(hole)

    return outer
}

const createSeatAssembly = ({ materials, isPriority = false, showBackSticker = true }) => {
    const group = new THREE.Group()
    const cushionMat = isPriority ? materials.priorityCushion : materials.regularCushion

    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.085, 0.42), cushionMat)
    baseMesh.position.set(0, -0.58, 0.04)
    group.add(baseMesh)

    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 0.06), materials.darkMetal)
    legMesh.position.set(0, -0.8, -0.02)
    group.add(legMesh)

    const backGroup = new THREE.Group()
    backGroup.position.set(0, -0.54, -0.14)
    backGroup.rotation.x = 0.11

    const cushionBack = new THREE.Mesh(new THREE.BoxGeometry(0.395, 0.56, 0.055), cushionMat)
    cushionBack.position.set(0, 0.28, -0.025)
    backGroup.add(cushionBack)

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.21, 0.062), cushionMat)
    headrest.position.set(0, 0.65, -0.024)
    backGroup.add(headrest)

    for (const side of [-1, 1]) {
        const bolster = new THREE.Mesh(
            new THREE.BoxGeometry(0.066, 0.56, 0.082),
            isPriority ? materials.priorityBolster : materials.creamBolster
        )
        bolster.position.set(side * 0.174, 0.29, 0.006)
        backGroup.add(bolster)
    }

    const rearShell = new THREE.Mesh(new THREE.BoxGeometry(0.385, 0.64, 0.036), materials.seatShell)
    rearShell.position.set(0, 0.32, 0.022)
    backGroup.add(rearShell)

    for (const side of [-1, 1]) {
        const handleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.095, 8), materials.seatHandle)
        handleTop.rotation.z = Math.PI * 0.5
        handleTop.position.set(side * 0.15, 0.745, 0)
        backGroup.add(handleTop)

        const handleSide = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.155, 8), materials.seatHandle)
        handleSide.rotation.z = side * 0.24
        handleSide.position.set(side * 0.19, 0.675, 0)
        backGroup.add(handleSide)
    }

    if (showBackSticker) {
        const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.125), materials.seatSticker)
        sticker.position.set(0, 0.44, 0.042)
        backGroup.add(sticker)
    }

    group.add(backGroup)
    return group
}

const createStopBellUnit = (materials) => {
    const group = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.112, 0.04), materials.darkMetal)
    group.add(body)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.09), materials.bellFace)
    face.position.set(0, 0, 0.021)
    group.add(face)
    return group
}

/**
 * Builds a photo-faithful, real-alike Three.js 3D interior of the Hong Kong KMB Red Bus
 * Dennis Enviro500 MMC (ATENU) lower deck, modeled directly from the lower-deck front
 * reference photo and extending rearward to the exit door & straight staircase hub.
 */
export const buildCabinScene = ({ isLight = false }) => {
    const root = new THREE.Group()
    const disposables = []
    const track = (obj) => {
        if (obj) disposables.push(obj)
        return obj
    }

    const ceilingY = CABIN_DIMENSIONS.ceilingY
    const floorY = CABIN_DIMENSIONS.floorY
    const halfW = CABIN_DIMENSIONS.halfWidth
    const frontZ = CABIN_DIMENSIONS.frontBulkheadZ
    const rearZ = CABIN_DIMENSIONS.rearZ
    const cabinLen = rearZ - frontZ
    const midZ = (rearZ + frontZ) * 0.5

    // Procedural PBR textures
    const woodTex = track(createWoodGrainTexture())
    const floorTex = track(createTransitFloorTexture())
    const { texture: welcomeLedTex, update: updateLedDisplay } = createLedDotMatrixDisplay()
    track(welcomeLedTex)
    const airVentTex = track(createAirVentGrilleTexture())
    const ceilingHatchTex = track(createCeilingHatchTexture())
    const leftGreenSignTex = track(createLeftGreenSignTexture())
    const leftRedWarningTex = track(createLeftRedWarningTexture())
    const themeTextureCache = { light: null, dark: null }
    const getThemeTextures = (lightMode) => {
        const key = lightMode ? 'light' : 'dark'
        if (!themeTextureCache[key]) {
            themeTextureCache[key] = {
                frontExt: track(createExteriorStreetTexture(lightMode, { variant: 'front' })),
                sideExt: track(createExteriorStreetTexture(lightMode, { variant: 'side-foliage' })),
                mirror: track(createRearviewMirrorTexture(lightMode)),
            }
        }
        return themeTextureCache[key]
    }
    let currentIsLight = isLight
    const initialThemeTextures = getThemeTextures(isLight)
    const mirrorReflectTex = initialThemeTextures.mirror
    const cabNoticeTex = track(createCabNoticeStripTexture())
    const regularCushionTex = track(createVogelSeatCushionTexture(false))
    const priorityCushionTex = track(createVogelSeatCushionTexture(true))
    const stickerTex = track(createSeatbackStickerTexture())
    const bellFaceTex = track(createStopBellFaceTexture())
    const exitSignTex = track(createExitSignTexture())
    const epaymentTopSignTex = track(createEpaymentTopSignTexture())
    const epaymentTex = track(createEpaymentReaderTexture('10.2', { blueLit: true }))
    const octopusTex = track(createOctopusReaderTexture('10.2', '5.1', { blueLit: true }))
    const driverDashTex = track(createDriverDashboardTexture())
    const cockpitScreenTex = track(createCockpitScreenTexture())
    const driverFareCtrlTex = track(createDriverFareControllerTexture('10.2'))
    const lowerStopBellLampTex = track(createRedIndicatorLampTexture())
    const sideSignBoxTex = track(createSideSignBoxTexture())
    const doorPostStickerTex = track(createDoorPostStickerTexture())
    const wheelchairBellTex = track(createWheelchairBellTexture())
    const lowerFleetPlateTex = track(createFleetStickerTexture('VC 3277', { roundedPlate: true }))
    const frontExteriorTex = initialThemeTextures.frontExt
    const sideExteriorTex = initialThemeTextures.sideExt

    // Shared PBR materials tuned for clean cool-white ambient lighting & dark floor throughout
    const materials = {
        ceiling: track(new THREE.MeshStandardMaterial({
            color: 0xeef2f7, // Crisp cool off-white molded lower-deck ceiling
            roughness: 0.62,
            metalness: 0.03,
        })),
        ceilingSeam: track(new THREE.MeshStandardMaterial({
            color: 0x3b4048, // Crisp dark seam lines dividing ceiling panels
            roughness: 0.65,
        })),
        ceilingHatch: track(new THREE.MeshStandardMaterial({
            map: ceilingHatchTex,
            roughness: 0.44,
            metalness: 0.04,
        })),
        airVentGrille: track(new THREE.MeshStandardMaterial({
            map: airVentTex,
            roughness: 0.52,
            metalness: 0.14,
        })),
        silverRail: track(new THREE.MeshStandardMaterial({
            color: 0xd8dee6, // Brushed metallic silver overhead handrail & vent trim
            roughness: 0.22,
            metalness: 0.86,
        })),
        ledCreamFrame: track(new THREE.MeshStandardMaterial({
            color: 0xe3e8ef, // Cool off-white molded ceiling collar framing the big black LED shell
            roughness: 0.34,
            metalness: 0.06,
        })),
        ledShellGlossBlack: track(new THREE.MeshStandardMaterial({
            color: 0x090b0f, // Continuous satin smoked-acrylic black shell blending seamlessly with the LED PCB
            roughness: 0.44,
            metalness: 0.08,
        })),
        ledMatteBlack: track(new THREE.MeshStandardMaterial({
            color: 0x080a0e, // Matching dark recessed bezel around the 128×16 dot matrix
            roughness: 0.5,
            metalness: 0.06,
        })),
        lowerFleetPlateBody: track(new THREE.MeshStandardMaterial({
            color: 0xeeeff1,
            roughness: 1,
            metalness: 0,
        })),
        lowerFleetPlate: track(new THREE.MeshStandardMaterial({
            map: lowerFleetPlateTex,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: lowerFleetPlateTex,
            emissiveIntensity: 0.38,
            roughness: 1,
            metalness: 0,
            transparent: true,
            alphaTest: 0.05,
        })),
        lowerStopLampBody: track(new THREE.MeshStandardMaterial({
            color: 0x3b0a0e,
            emissive: new THREE.Color(0xb91c1c),
            emissiveIntensity: 0,
            roughness: 0.18,
            metalness: 0.14,
        })),
        lowerStopLampFace: track(new THREE.MeshStandardMaterial({
            map: lowerStopBellLampTex,
            color: 0x4a0d12,
            emissive: new THREE.Color(0xff2a22),
            emissiveMap: lowerStopBellLampTex,
            emissiveIntensity: 0,
            roughness: 0.14,
            metalness: 0.1,
            transparent: true,
            alphaTest: 0.05,
        })),
        makerBadge: track(new THREE.MeshBasicMaterial({
            color: 0xcbd5e1,
            transparent: true,
            opacity: 0.5,
        })),
        driverDashboardFace: track(new THREE.MeshStandardMaterial({
            map: driverDashTex,
            emissive: new THREE.Color(0x93c5fd),
            emissiveMap: driverDashTex,
            emissiveIntensity: isLight ? 0.78 : 1.25,
            roughness: 0.24,
            metalness: 0.1,
        })),
        cockpitScreenFace: track(new THREE.MeshStandardMaterial({
            map: cockpitScreenTex,
            emissive: new THREE.Color(0xbae6fd),
            emissiveMap: cockpitScreenTex,
            emissiveIntensity: isLight ? 0.65 : 1.05,
            roughness: 0.18,
            metalness: 0.08,
        })),
        driverFareCtrlFace: track(new THREE.MeshStandardMaterial({
            map: driverFareCtrlTex,
            emissive: new THREE.Color(0x60a5fa),
            emissiveMap: driverFareCtrlTex,
            emissiveIntensity: isLight ? 0.52 : 0.88,
            roughness: 0.26,
            metalness: 0.1,
        })),
        acrylicPartition: track(new THREE.MeshStandardMaterial({
            color: isLight ? 0xe0f2fe : 0x7dd3fc, // Crystal-clear cool-tinted acrylic cab partition
            transparent: true,
            opacity: isLight ? 0.16 : 0.2,
            roughness: 0.05,
            metalness: 0.34,
            side: THREE.DoubleSide,
        })),
        acrylicEdge: track(new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: isLight ? 0.55 : 0.42,
        })),
        mirrorReflection: track(new THREE.MeshStandardMaterial({
            map: mirrorReflectTex,
            roughness: 0.14,
            metalness: 0.32,
        })),
        leftGreenSign: track(new THREE.MeshBasicMaterial({ map: leftGreenSignTex })),
        leftRedWarning: track(new THREE.MeshBasicMaterial({ map: leftRedWarningTex })),
        redCove: track(new THREE.MeshStandardMaterial({
            color: 0x6b1522, // Deep glossy dark maroon ceiling cove panel (matching close-up photo)
            roughness: 0.34,
            metalness: 0.08,
        })),
        pillarCream: track(new THREE.MeshStandardMaterial({
            color: 0xe3e0d8,
            roughness: 0.46,
            metalness: 0.04,
        })),
        sideSignBoxFace: track(new THREE.MeshStandardMaterial({
            map: sideSignBoxTex,
            roughness: 0.46,
            metalness: 0.04,
        })),
        doorFrameAluminum: track(new THREE.MeshStandardMaterial({
            color: 0xd0d6dc, // Brushed light-grey anodized aluminum bus door leaf frame
            roughness: 0.32,
            metalness: 0.42,
        })),
        doorPostSticker: track(new THREE.MeshStandardMaterial({
            map: doorPostStickerTex,
            roughness: 0.4,
            metalness: 0.02,
        })),
        wheelchairBellFace: track(new THREE.MeshStandardMaterial({
            map: wheelchairBellTex,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0,
            roughness: 0.35,
            metalness: 0.08,
        })),
        woodWall: track(new THREE.MeshStandardMaterial({
            map: woodTex,
            roughness: 0.52,
            metalness: 0.05,
        })),
        floor: track(new THREE.MeshStandardMaterial({
            map: floorTex,
            roughness: 0.72,
            metalness: 0.06,
        })),
        glossCharcoal: track(new THREE.MeshStandardMaterial({
            color: 0x20262c, // Dark slate-grey lower-deck cab & wheel-arch paneling
            roughness: 0.26,
            metalness: 0.18,
        })),
        stepEdgeOrange: track(new THREE.MeshStandardMaterial({
            color: 0xe2972c, // Warm orange-yellow staircase step nosing edges
            roughness: 0.34,
            metalness: 0.14,
        })),
        frostedGlass: track(new THREE.MeshStandardMaterial({
            color: isLight ? 0xb4c8cf : 0x6c828c, // Translucent milky blue-grey curved frosted-glass divider
            transparent: true,
            opacity: isLight ? 0.58 : 0.64,
            roughness: 0.46,
            metalness: 0.08,
            side: THREE.DoubleSide,
        })),
        cabMetalGrey: track(new THREE.MeshStandardMaterial({
            color: 0x67707a, // Satin powder-coated industrial grey metal cab partition panel
            roughness: 0.56,
            metalness: 0.36,
        })),
        cabMetalBlack: track(new THREE.MeshStandardMaterial({
            color: 0x1e2329, // Matte charcoal-black metal accent panels & trim
            roughness: 0.52,
            metalness: 0.32,
        })),
        darkDash: track(new THREE.MeshStandardMaterial({
            color: 0x1b1e24,
            roughness: 0.48,
            metalness: 0.14,
        })),
        darkMetal: track(new THREE.MeshStandardMaterial({
            color: 0x14171c,
            roughness: 0.36,
            metalness: 0.52,
        })),
        rubberSeal: track(new THREE.MeshStandardMaterial({
            color: 0x101216,
            roughness: 0.85,
            metalness: 0.05,
        })),
        tvBezelBlack: track(new THREE.MeshStandardMaterial({
            color: 0x0b0e13,
            roughness: 0.18,
            metalness: 0.28,
        })),
        tvSilverRim: track(new THREE.MeshStandardMaterial({
            color: 0xd4dbe4,
            roughness: 0.24,
            metalness: 0.82,
        })),
        tvScreenBack: track(new THREE.MeshStandardMaterial({
            color: 0x05070a,
            roughness: 0.14,
            metalness: 0.18,
        })),
        mirrorChrome: track(new THREE.MeshStandardMaterial({
            color: 0xeef3f8,
            roughness: 0.08,
            metalness: 0.94,
        })),
        pole: track(new THREE.MeshStandardMaterial({
            color: ATENU_POLE_COLOR,
            roughness: 0.3,
            metalness: 0.16,
        })),
        overheadRailBrown: track(new THREE.MeshStandardMaterial({
            color: ATENU_POLE_COLOR,
            roughness: 0.3,
            metalness: 0.16,
        })),
        strapDarkGrey: track(new THREE.MeshStandardMaterial({
            color: 0x3b3d42, // Dark grey looped webbing strap & molded sleeve
            roughness: 0.62,
            metalness: 0.06,
        })),
        strapScrew: track(new THREE.MeshStandardMaterial({
            color: 0x3a2414, // Recessed dark bronze/brown screw head near top apex
            roughness: 0.42,
            metalness: 0.58,
        })),
        strapYellow: track(new THREE.MeshStandardMaterial({
            color: ATENU_STRAP_COLOR,
            roughness: 0.32,
            metalness: 0.06,
        })),
        amberLed: track(new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 0.85,
            roughness: 0.25,
        })),
        wheelchairRed: track(new THREE.MeshStandardMaterial({
            color: 0xa41c2b, // Vivid crimson padded wheelchair backrest from the photo
            roughness: 0.56,
            metalness: 0.04,
        })),
        buckleBlue: track(new THREE.MeshStandardMaterial({
            color: 0x1d4ed8,
            roughness: 0.35,
            metalness: 0.12,
        })),
        regularCushion: track(new THREE.MeshStandardMaterial({
            map: regularCushionTex,
            roughness: 0.62,
            metalness: 0.03,
        })),
        priorityCushion: track(new THREE.MeshStandardMaterial({
            map: priorityCushionTex,
            roughness: 0.6,
            metalness: 0.03,
        })),
        creamBolster: track(new THREE.MeshStandardMaterial({
            color: 0xd5c6ad,
            roughness: 0.62,
        })),
        priorityBolster: track(new THREE.MeshStandardMaterial({
            color: 0xe1d5c1,
            roughness: 0.62,
        })),
        seatShell: track(new THREE.MeshStandardMaterial({
            color: 0x2e323a,
            roughness: 0.44,
            metalness: 0.08,
        })),
        seatHandle: track(new THREE.MeshStandardMaterial({
            color: 0x17191d,
            roughness: 0.38,
            metalness: 0.2,
        })),
        seatSticker: track(new THREE.MeshBasicMaterial({ map: stickerTex })),
        welcomeLed: track(new THREE.MeshBasicMaterial({
            map: welcomeLedTex,
            toneMapped: false,
            fog: false,
        })),
        cabNotice: track(new THREE.MeshBasicMaterial({ map: cabNoticeTex })),
        exitSign: track(new THREE.MeshStandardMaterial({
            map: exitSignTex,
            emissive: new THREE.Color(0x166534),
            emissiveIntensity: isLight ? 0.34 : 0.72,
            roughness: 0.3,
        })),
        epaymentTopSign: track(new THREE.MeshStandardMaterial({
            map: epaymentTopSignTex,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: epaymentTopSignTex,
            emissiveIntensity: isLight ? 0.14 : 0.24,
            roughness: 0.3,
            metalness: 0.06,
            transparent: true,
            alphaTest: 0.05,
            side: THREE.DoubleSide,
        })),
        epaymentFace: track(new THREE.MeshStandardMaterial({
            map: epaymentTex,
            emissive: new THREE.Color(0x93c5fd),
            emissiveMap: epaymentTex,
            emissiveIntensity: isLight ? 0.42 : 0.72,
            roughness: 0.26,
            metalness: 0.08,
            transparent: true,
            alphaTest: 0.05,
        })),
        octopusFace: track(new THREE.MeshStandardMaterial({
            map: octopusTex,
            emissive: new THREE.Color(0x60a5fa),
            emissiveMap: octopusTex,
            emissiveIntensity: isLight ? 0.46 : 0.82,
            roughness: 0.24,
            metalness: 0.08,
            transparent: true,
            alphaTest: 0.05,
        })),
        paymentMountBracket: track(new THREE.MeshStandardMaterial({
            color: 0x3a2d24, // Dark brown-charcoal angled mounting plate behind the dual fare terminal
            roughness: 0.42,
            metalness: 0.24,
        })),
        bellFace: track(new THREE.MeshStandardMaterial({
            map: bellFaceTex,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0,
            roughness: 0.35,
        })),
        yellowFloorStripe: track(new THREE.MeshStandardMaterial({
            color: 0xeab308,
            roughness: 0.55,
        })),
        windowGlass: track(new THREE.MeshStandardMaterial({
            color: isLight ? 0xc2d5cd : 0x1e293b, // Subtle green-grey heat-absorbing bus window tint in daylight
            transparent: true,
            opacity: isLight ? 0.12 : 0.32,
            roughness: 0.08,
            metalness: 0.28,
        })),
        partitionGlass: track(new THREE.MeshStandardMaterial({
            color: 0xd8e2ec,
            transparent: true,
            opacity: 0.22,
            roughness: 0.08,
            metalness: 0.24,
        })),
        frontBackdrop: track(new THREE.MeshBasicMaterial({
            map: frontExteriorTex,
            side: THREE.DoubleSide,
        })),
        leftBackdrop: track(new THREE.MeshBasicMaterial({
            map: sideExteriorTex,
            side: THREE.DoubleSide,
        })),
        rightBackdrop: track(new THREE.MeshBasicMaterial({
            map: sideExteriorTex,
            side: THREE.DoubleSide,
        })),
    }

    // 1. Exterior Hong Kong scenery outside front windscreen & side windows
    const frontBackdrop = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 4.2)), materials.frontBackdrop)
    frontBackdrop.position.set(0, 0.12, frontZ - 1.35)
    root.add(frontBackdrop)

    const leftBackdrop = new THREE.Mesh(track(new THREE.PlaneGeometry(cabinLen + 3.2, 3.8)), materials.leftBackdrop)
    leftBackdrop.position.set(-(halfW + 0.95), 0.08, midZ)
    leftBackdrop.rotation.y = Math.PI * 0.5
    root.add(leftBackdrop)

    const rightBackdrop = new THREE.Mesh(track(new THREE.PlaneGeometry(cabinLen + 3.2, 3.8)), materials.rightBackdrop)
    rightBackdrop.position.set(halfW + 0.95, 0.08, midZ)
    rightBackdrop.rotation.y = -Math.PI * 0.5
    root.add(rightBackdrop)

    // 2. Matte mineral-speckled charcoal transit floor + twin yellow standing-limit stripes (from photo!)
    const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(halfW * 2, cabinLen)), materials.floor)
    floor.rotation.x = -Math.PI * 0.5
    floor.position.set(0, floorY, midZ)
    root.add(floor)

    // Signature twin yellow floor stripes right across the lower-deck front aisle (meeting the dark-grey cab wall at x = +0.34)
    for (const sz of [-3.78, -4.02]) {
        const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.004, 0.036)), materials.yellowFloorStripe)
        stripe.position.set(-0.04, floorY + 0.003, sz)
        root.add(stripe)
    }

    // 3. Smooth gently arched off-white/beige molded ceiling panels, dark seam lines, hatch, silver-trimmed vents & speaker pod
    const ceilingWidth = 1.56
    const getCeilingArchY = (x) => ceilingY - 0.11 * x * x
    const getCeilingArchTiltZ = (x) => Math.atan(-0.22 * x)

    const ceilingGeo = track(new THREE.PlaneGeometry(ceilingWidth, cabinLen, 24, 1))
    const ceilingPos = ceilingGeo.attributes.position
    for (let i = 0; i < ceilingPos.count; i++) {
        const vx = ceilingPos.getX(i)
        // Before rotating +PI/2 around X, local +Z maps to world -Y, so positive local Z curves downward
        ceilingPos.setZ(i, 0.11 * vx * vx)
    }
    ceilingGeo.computeVertexNormals()
    const ceiling = new THREE.Mesh(ceilingGeo, materials.ceiling)
    ceiling.rotation.x = Math.PI * 0.5
    ceiling.position.set(0, ceilingY, midZ)
    root.add(ceiling)

    // Curved dark horizontal seam lines dividing the molded ceiling panels
    const seamCurvePoints = []
    for (let i = 0; i <= 16; i++) {
        const sx = -ceilingWidth * 0.5 + (i / 16) * ceilingWidth
        seamCurvePoints.push(new THREE.Vector3(sx, getCeilingArchY(sx) - 0.003, 0))
    }
    const seamTubeGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamCurvePoints), 20, 0.0045, 6, false))
    for (let z = rearZ - 0.6; z > frontZ + 0.9; z -= 1.18) {
        const seam = new THREE.Mesh(seamTubeGeo, materials.ceilingSeam)
        seam.position.set(0, 0, z)
        root.add(seam)
    }

    // Helper: recessed rectangular black louvered air vent framed in metallic silver trim
    const addSilverTrimmedVent = (x, z, width = 0.088, length = 0.24) => {
        const ventGroup = new THREE.Group()
        const trim = new THREE.Mesh(track(new THREE.BoxGeometry(width + 0.022, 0.012, length + 0.022)), materials.silverRail)
        ventGroup.add(trim)
        const recess = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.014, length)), materials.darkMetal)
        recess.position.y = -0.003
        ventGroup.add(recess)
        const grille = new THREE.Mesh(track(new THREE.PlaneGeometry(width - 0.008, length - 0.012)), materials.airVentGrille)
        grille.rotation.x = Math.PI * 0.5
        grille.position.y = -0.011
        ventGroup.add(grille)
        ventGroup.position.set(x, getCeilingArchY(x) - 0.004, z)
        ventGroup.rotation.z = getCeilingArchTiltZ(x)
        root.add(ventGroup)
    }

    // Center longitudinal rectangular vents + forward twin vents (matching reference photo!)
    for (const vz of [1.2, 0.0, -1.2, -2.25, -3.18, -4.08]) {
        addSilverTrimmedVent(0.02, vz, 0.086, 0.23)
    }
    addSilverTrimmedVent(-0.07, -4.76, 0.072, 0.18)
    addSilverTrimmedVent(0.14, -4.76, 0.072, 0.18)

    // Left-side longitudinal slim silver-trimmed vents running above the silver handrail
    for (const lvz of [-3.65, -4.35, -4.95]) {
        addSilverTrimmedVent(-0.56, lvz, 0.044, 0.17)
    }

    // Right-side recessed black ceiling slot vent right beside the frosted-glass / cab header (matching right-side photo!)
    const rightSlotVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.014, 0.28)), materials.ledMatteBlack)
    rightSlotVent.position.set(0.24, getCeilingArchY(0.24) - 0.004, -2.52)
    rightSlotVent.rotation.z = getCeilingArchTiltZ(0.24)
    root.add(rightSlotVent)

    // Twin recessed circular eyeball AC pods just ahead of the front LED sign (matching cool front bay)
    for (const px of [-0.18, 0.16]) {
        const podGroup = new THREE.Group()
        const podFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.016, 0.095)), materials.darkMetal)
        podGroup.add(podFrame)
        for (const ox of [-0.04, 0.04]) {
            const nozzle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.03, 0.018, 12)), materials.rubberSeal)
            nozzle.position.set(ox, -0.01, 0)
            podGroup.add(nozzle)
        }
        podGroup.position.set(px, getCeilingArchY(px) - 0.008, -4.9)
        podGroup.rotation.z = getCeilingArchTiltZ(px)
        root.add(podGroup)
    }

    // Flush-mounted rectangular access hatch panel on the forward right ceiling (matching photo!)
    const ceilingHatch = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.56)), materials.ceilingHatch)
    ceilingHatch.rotation.x = Math.PI * 0.5
    ceilingHatch.rotation.z = getCeilingArchTiltZ(0.38)
    ceilingHatch.position.set(0.38, getCeilingArchY(0.38) - 0.004, -4.22)
    root.add(ceilingHatch)

    // Rectangular matte-black speaker housing with two circular grilles on the upper-left ceiling (matching photo!)
    const speakerGroup = new THREE.Group()
    const speakerBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.17, 0.048, 0.3)), materials.darkDash)
    speakerGroup.add(speakerBody)
    const speakerBezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.158, 0.012, 0.286)), materials.darkMetal)
    speakerBezel.position.y = -0.022
    speakerGroup.add(speakerBezel)
    for (const oz of [-0.068, 0.068]) {
        const outerRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.056, 0.014, 18)), materials.rubberSeal)
        outerRing.position.set(0, -0.028, oz)
        speakerGroup.add(outerRing)
        const coneCenter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.034, 0.016, 14)), materials.darkMetal)
        coneCenter.position.set(0, -0.03, oz)
        speakerGroup.add(coneCenter)
    }
    for (const [sx, sz] of [[-0.066, -0.128], [0.066, -0.128], [-0.066, 0.128], [0.066, 0.128]]) {
        const screw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.005, 0.005, 0.008, 8)), materials.silverRail)
        screw.position.set(sx, -0.027, sz)
        speakerGroup.add(screw)
    }
    speakerGroup.position.set(-0.46, getCeilingArchY(-0.46) - 0.024, -3.22)
    speakerGroup.rotation.z = getCeilingArchTiltZ(-0.46)
    root.add(speakerGroup)

    // 4. Upper-left deep burgundy red ceiling trim cove with recessed black circular speaker grille (matching photo!)
    const leftCove = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.03, cabinLen)), materials.redCove)
    leftCove.rotation.z = 0.52
    leftCove.position.set(-0.98, ceilingY - 0.165, midZ)
    root.add(leftCove)

    // Slim brushed silver trim channel separating the arched cream ceiling from the burgundy cove
    const leftCoveSilverTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.018, cabinLen)), materials.silverRail)
    leftCoveSilverTrim.rotation.z = 0.25
    leftCoveSilverTrim.position.set(-0.69, ceilingY - 0.055, midZ)
    root.add(leftCoveSilverTrim)

    // Circular black recessed ceiling speaker grille in the dark red cove directly above the TV (matching photo!)
    const leftCoveSpeakerGroup = new THREE.Group()
    const leftCovePod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.082, 0.088, 0.022, 22)), materials.rubberSeal)
    leftCoveSpeakerGroup.add(leftCovePod)
    const leftCovePodCenter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 20)), materials.darkMetal)
    leftCoveSpeakerGroup.add(leftCovePodCenter)
    leftCoveSpeakerGroup.rotation.z = 0.52
    leftCoveSpeakerGroup.position.set(-0.92, ceilingY - 0.175, -2.85)
    root.add(leftCoveSpeakerGroup)

    // Right ceiling trim seam channel where matte off-white ceiling meets upper wood-grain stairwell wall & cab header
    const rightCeilingChannel = new THREE.Mesh(track(new THREE.BoxGeometry(0.048, 0.024, cabinLen)), materials.ledMatteBlack)
    rightCeilingChannel.rotation.z = -0.22
    rightCeilingChannel.position.set(0.37, getCeilingArchY(0.37) - 0.008, midZ)
    root.add(rightCeilingChannel)

    const rightCoveTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.03, cabinLen)), materials.darkDash)
    rightCoveTrim.rotation.z = -0.52
    rightCoveTrim.position.set(0.98, ceilingY - 0.165, midZ)
    root.add(rightCoveTrim)

    // 5. Left panoramic window, warm oak lower wall, cream pillar & horizontal orange window safety bar
    const windowTopY = ceilingY - 0.31
    const windowBottomY = -0.34
    const windowH = windowTopY - windowBottomY
    const lowerWallH = windowBottomY - floorY

    const sideSignBoxRearZ = -2.94
    const sideSignBoxFrontZ = -4.34
    const sideSignBoxLen = sideSignBoxRearZ - sideSignBoxFrontZ
    const sideSignBoxCenterZ = (sideSignBoxRearZ + sideSignBoxFrontZ) * 0.5

    const addSideWallSegment = (side, zStart, zEnd, { waistRailZStart = zStart } = {}) => {
        const segLen = zEnd - zStart
        const segMid = (zStart + zEnd) * 0.5

        const lowerWall = new THREE.Mesh(track(new THREE.PlaneGeometry(segLen, lowerWallH)), materials.woodWall)
        lowerWall.rotation.y = -side * Math.PI * 0.5
        lowerWall.position.set(side * halfW, floorY + lowerWallH * 0.5, segMid)
        root.add(lowerWall)

        const sideGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(segLen, windowH)), materials.windowGlass)
        sideGlass.rotation.y = -side * Math.PI * 0.5
        sideGlass.position.set(side * (halfW + 0.01), windowBottomY + windowH * 0.5, segMid)
        root.add(sideGlass)

        const waistLen = zEnd - waistRailZStart
        const waistMid = (waistRailZStart + zEnd) * 0.5
        const waistRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.068, waistLen)), materials.pillarCream)
        waistRail.position.set(side * (halfW - 0.02), windowBottomY, waistMid)
        root.add(waistRail)

        const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.068, segLen)), materials.pillarCream)
        topRail.position.set(side * (halfW - 0.02), windowTopY + 0.02, segMid)
        root.add(topRail)
    }

    // Left wall (leaving openings for Front Entrance Door [-5.55..-4.34] & vestibule [-6.65..-5.55], and Middle Exit Door [-0.95..+0.85])
    addSideWallSegment(-1, sideSignBoxFrontZ, -0.95)
    addSideWallSegment(-1, 0.85, rearZ)
    // Right wall
    addSideWallSegment(1, frontZ + 0.15, rearZ)

    // Cream window pillar & lower fiberglass trim panel beside the TV & wheelchair console (exact photo detail!)
    const leftMainPillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, windowH + 0.1, 0.16)), materials.pillarCream)
    leftMainPillar.position.set(-halfW + 0.05, windowBottomY + windowH * 0.5, -2.92)
    root.add(leftMainPillar)

    // 牌箱 rests directly on top of waistRail (top at windowBottomY + 0.034 = -0.306) up to y = 0.06
    const sideSignBoxBottomY = windowBottomY + 0.034
    const sideSignBoxTopY = 0.06
    const sideSignBoxH = sideSignBoxTopY - sideSignBoxBottomY
    const sideSignBoxCenterY = (sideSignBoxBottomY + sideSignBoxTopY) * 0.5

    const leftWhiteLowerPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, sideSignBoxH, sideSignBoxLen)), materials.pillarCream)
    leftWhiteLowerPanel.position.set(-halfW + 0.05, sideSignBoxCenterY, sideSignBoxCenterZ)
    root.add(leftWhiteLowerPanel)

    // Molded fiberglass face with shallow embossed slot & recessed Phillips screws (photo reference)
    const leftSideSignBoxFace = new THREE.Mesh(track(new THREE.PlaneGeometry(sideSignBoxLen, sideSignBoxH)), materials.sideSignBoxFace)
    leftSideSignBoxFace.rotation.y = Math.PI * 0.5
    leftSideSignBoxFace.position.set(-halfW + 0.091, sideSignBoxCenterY, sideSignBoxCenterZ)
    root.add(leftSideSignBoxFace)

    // Horizontal orange-yellow window guard bar with mounting flanges across the foreground left window
    const leftWindowBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.017, 1.48, 12)), materials.pole)
    leftWindowBar.rotation.x = Math.PI * 0.5
    leftWindowBar.position.set(-halfW + 0.1, -0.02, -2.18)
    root.add(leftWindowBar)

    const leftWindowBarFlange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 12)), materials.pole)
    leftWindowBarFlange.rotation.z = Math.PI * 0.5
    leftWindowBarFlange.position.set(-halfW + 0.075, -0.02, -2.89)
    root.add(leftWindowBarFlange)

    // Lower wheelchair-bay horizontal mustard-yellow grab handrail with oval bolted flanges,
    // centered black wheelchair STOP bell unit & wall USB port (matching photo reference)
    const wcWallRailGroup = new THREE.Group()
    const wcWallRailY = -0.49
    const wcWallRailFrontZ = -2.66
    const wcWallRailRearZ = -1.62
    const wcWallRailMidZ = (wcWallRailFrontZ + wcWallRailRearZ) * 0.5
    const wcWallRailX = -halfW + 0.074

    const wcWallRailPath = new THREE.CurvePath()
    wcWallRailPath.add(new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-halfW + 0.008, wcWallRailY, wcWallRailFrontZ),
        new THREE.Vector3(wcWallRailX, wcWallRailY, wcWallRailFrontZ),
        new THREE.Vector3(wcWallRailX, wcWallRailY, wcWallRailFrontZ + 0.1)
    ))
    wcWallRailPath.add(new THREE.LineCurve3(
        new THREE.Vector3(wcWallRailX, wcWallRailY, wcWallRailFrontZ + 0.1),
        new THREE.Vector3(wcWallRailX, wcWallRailY, wcWallRailRearZ - 0.1)
    ))
    wcWallRailPath.add(new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(wcWallRailX, wcWallRailY, wcWallRailRearZ - 0.1),
        new THREE.Vector3(wcWallRailX, wcWallRailY, wcWallRailRearZ),
        new THREE.Vector3(-halfW + 0.008, wcWallRailY, wcWallRailRearZ)
    ))

    const wcWallRailMesh = new THREE.Mesh(
        track(new THREE.TubeGeometry(wcWallRailPath, 36, 0.016, 12, false)),
        materials.pole
    )
    wcWallRailGroup.add(wcWallRailMesh)

    // Oval yellow mounting flanges with dual dark mounting bolts at both ends of the handrail
    const ovalFlangeGeo = track(new THREE.CylinderGeometry(0.026, 0.028, 0.01, 16))
    const flangeBoltGeo = track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 8))
    for (const [fz, outwardSign] of [[wcWallRailFrontZ, -1], [wcWallRailRearZ, 1]]) {
        const flange = new THREE.Mesh(ovalFlangeGeo, materials.pole)
        flange.rotation.z = Math.PI * 0.5
        flange.scale.set(1, 1, 1.55)
        flange.position.set(-halfW + 0.006, wcWallRailY, fz + outwardSign * 0.014)
        wcWallRailGroup.add(flange)

        for (const bz of [fz + outwardSign * 0.022, fz + outwardSign * 0.038]) {
            const bolt = new THREE.Mesh(flangeBoltGeo, materials.darkMetal)
            bolt.rotation.z = Math.PI * 0.5
            bolt.position.set(-halfW + 0.009, wcWallRailY, bz)
            wcWallRailGroup.add(bolt)
        }
    }

    // Center black wheelchair STOP bell housing clamped onto the horizontal bar
    const wcWallBellBody = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.04, 0.044, 0.125)),
        materials.darkMetal
    )
    wcWallBellBody.position.set(wcWallRailX + 0.003, wcWallRailY, wcWallRailMidZ)
    wcWallRailGroup.add(wcWallBellBody)

    const wcWallBellFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.118, 0.04)),
        materials.wheelchairBellFace
    )
    wcWallBellFace.rotation.y = Math.PI * 0.5
    wcWallBellFace.position.set(wcWallRailX + 0.024, wcWallRailY, wcWallRailMidZ)
    wcWallRailGroup.add(wcWallBellFace)

    // Round wall-mounted USB charging port with subtle blue LED indicator above the rear flange
    const usbRing = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.022, 0.024, 0.012, 16)),
        materials.darkMetal
    )
    usbRing.rotation.z = Math.PI * 0.5
    usbRing.position.set(-halfW + 0.006, wcWallRailY + 0.095, wcWallRailRearZ - 0.04)
    wcWallRailGroup.add(usbRing)

    const usbLed = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.012, 0.004)),
        track(new THREE.MeshBasicMaterial({ color: 0x3b82f6 }))
    )
    usbLed.rotation.y = Math.PI * 0.5
    usbLed.position.set(-halfW + 0.013, wcWallRailY + 0.088, wcWallRailRearZ - 0.04)
    wcWallRailGroup.add(usbLed)

    root.add(wcWallRailGroup)

    // 6. UPPER-LEFT 3D BUS TV BEZEL & WALL-PILLAR MOUNT (TARGET MONITOR LOCATION!)
    const tvGroup = new THREE.Group()
    tvGroup.position.set(TV_MOUNT_CONFIG.position.x, TV_MOUNT_CONFIG.position.y, TV_MOUNT_CONFIG.position.z)
    tvGroup.rotation.set(TV_MOUNT_CONFIG.rotationX, TV_MOUNT_CONFIG.rotationY, 0, 'YXZ')

    // Outer metallic silver trim silhouette
    const silverRimGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(TV_MOUNT_CONFIG.bezelWidth + 0.022, TV_MOUNT_CONFIG.bezelHeight + 0.022, 0.038, 0.092),
        { depth: 0.024, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 }
    ))
    const silverRimMesh = new THREE.Mesh(silverRimGeo, materials.tvSilverRim)
    silverRimMesh.position.set(0, 0, -0.028)
    tvGroup.add(silverRimMesh)

    // Main glossy jet-black rounded-trapezoid acrylic bezel
    const blackBezelGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(TV_MOUNT_CONFIG.bezelWidth, TV_MOUNT_CONFIG.bezelHeight, 0.032, 0.084),
        { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }
    ))
    const blackBezelMesh = new THREE.Mesh(blackBezelGeo, materials.tvBezelBlack)
    blackBezelMesh.position.set(0, 0, -0.02)
    tvGroup.add(blackBezelMesh)

    // Recessed matte-black LCD aperture plane where the live normal-mode MainDisplayPanel projects
    const tvScreenMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(TV_MOUNT_CONFIG.screenWidth, TV_MOUNT_CONFIG.screenHeight)),
        materials.tvScreenBack
    )
    tvScreenMesh.position.set(0, 0.006, 0.008)
    tvGroup.add(tvScreenMesh)

    // Subtle bottom-center silver emblem on the black TV bezel
    const tvLogo = new THREE.Mesh(track(new THREE.CircleGeometry(0.014, 12)), materials.tvSilverRim)
    tvLogo.position.set(0, -TV_MOUNT_CONFIG.bezelHeight * 0.43, 0.008)
    tvGroup.add(tvLogo)

    // Rear TV housing block connecting cleanly into the left pillar bracket
    const tvRearBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.36, 0.06)), materials.darkMetal)
    tvRearBox.position.set(-0.04, 0, -0.055)
    tvGroup.add(tvRearBox)

    root.add(tvGroup)

    // Wall-pillar mounting bracket tucked cleanly behind the left edge of the shifted monitor
    const pillarMountPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.28, 0.09)), materials.darkMetal)
    pillarMountPlate.position.set(-halfW + 0.11, 0.24, -3.38)
    root.add(pillarMountPlate)
    for (const ly of [0.18, 0.29]) {
        const indicator = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 10, 8)), materials.amberLed)
        indicator.position.set(-halfW + 0.14, ly, -3.36)
        root.add(indicator)
    }

    // Precompute the 4 exact 3D world-space corners of the active LCD screen plane [TL, TR, BR, BL]
    root.updateMatrixWorld(true)
    const halfScreenW = TV_MOUNT_CONFIG.screenWidth * 0.5
    const halfScreenH = TV_MOUNT_CONFIG.screenHeight * 0.5
    const tvScreenCornersWorld = [
        new THREE.Vector3(-halfScreenW, halfScreenH, 0.002),
        new THREE.Vector3(halfScreenW, halfScreenH, 0.002),
        new THREE.Vector3(halfScreenW, -halfScreenH, 0.002),
        new THREE.Vector3(-halfScreenW, -halfScreenH, 0.002),
    ].map((localPt) => tvScreenMesh.localToWorld(localPt))

    // 7. DARK-GREY SCULPTED WHEEL-WELL HOUSING, VERTICAL RED PADDED BACKREST & CURVED ORANGE HANDRAILS (MATCHING PHOTO!)
    const wcGroup = new THREE.Group()

    // Main dark-grey fiberglass wheel-well body extending forward under the TV monitor
    const wcBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.64, 1.46)), materials.glossCharcoal)
    wcBase.position.set(-0.82, floorY + 0.32, -3.48)
    wcGroup.add(wcBase)

    // Smoothly contoured rounded upper shoulder & flat top luggage deck of the wheel-well housing
    const wcUpperDeck = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.14, 1.44)), materials.glossCharcoal)
    wcUpperDeck.position.set(-0.85, floorY + 0.68, -3.49)
    wcGroup.add(wcUpperDeck)

    const wcAisleEdgeRoll = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 1.46, 16)), materials.glossCharcoal)
    wcAisleEdgeRoll.rotation.x = Math.PI * 0.5
    wcAisleEdgeRoll.position.set(-0.48, floorY + 0.66, -3.48)
    wcGroup.add(wcAisleEdgeRoll)

    // Sculpted dark-grey vertical left-side cheek shroud framing the red backrest & housing the blue buckle
    const wcLeftCheekGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.24, 0.68, 0.08, 0.02),
        { depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }
    ))
    const wcLeftCheek = new THREE.Mesh(wcLeftCheekGeo, materials.glossCharcoal)
    wcLeftCheek.position.set(-1.1, floorY + 0.34, -2.84)
    wcGroup.add(wcLeftCheek)

    // Contoured glossy dark-charcoal headrest dome & red backrest shifted leftward toward the left wall
    const backrestX = -0.85
    const headrestArchGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.35, 0.36, 0.165, 0.04),
        { depth: 0.085, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3 }
    ))
    const headrestArch = new THREE.Mesh(headrestArchGeo, materials.tvBezelBlack)
    headrestArch.position.set(backrestX, floorY + 0.86, -2.84)
    wcGroup.add(headrestArch)

    // Dark-grey molded plastic backing rim framing the vertical red padded backrest cushion
    const backrestShellGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.365, 0.84, 0.072, 0.052),
        { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }
    ))
    const backrestShell = new THREE.Mesh(backrestShellGeo, materials.glossCharcoal)
    backrestShell.position.set(backrestX, floorY + 0.45, -2.79)
    wcGroup.add(backrestShell)

    // Sleek single-piece rounded-rectangle vertical red padded backrest cushion facing the passenger (+Z)
    const redPadGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.33, 0.8, 0.064, 0.046),
        { depth: 0.055, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 3 }
    ))
    const redBackrest = new THREE.Mesh(redPadGeo, materials.wheelchairRed)
    redBackrest.position.set(backrestX, floorY + 0.45, -2.75)
    wcGroup.add(redBackrest)

    // Horizontal black restraint strap wrapping cleanly across the lower third of the red backrest
    const wcBelt = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.054, 0.022)), materials.rubberSeal)
    wcBelt.position.set(backrestX, floorY + 0.22, -2.675)
    wcGroup.add(wcBelt)

    // Chunky blue seatbelt retractor/buckle housing mounted on the left side of the strap
    const wcBlueHousingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.085, 0.1, 0.014, 0.014),
        { depth: 0.052, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }
    ))
    const wcBlueBuckle = new THREE.Mesh(wcBlueHousingGeo, materials.buckleBlue)
    wcBlueBuckle.position.set(backrestX - 0.24, floorY + 0.22, -2.72)
    wcGroup.add(wcBlueBuckle)

    // Right-side black buckle receiver with small red release button
    const wcRightLatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, 0.066, 0.036)), materials.darkMetal)
    wcRightLatch.position.set(backrestX + 0.21, floorY + 0.22, -2.69)
    wcGroup.add(wcRightLatch)
    const wcLatchButton = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.028, 0.01)), materials.wheelchairRed)
    wcLatchButton.position.set(backrestX + 0.21, floorY + 0.22, -2.67)
    wcGroup.add(wcLatchButton)

    // Level, perspective-true yellow wheel-well luggage guard rail running parallel to the flat wheel-well deck
    // (19 cm above wcUpperDeck top) from the front stanchion to a crisp 90° corner bend into the backrest side
    const wcRailY = floorY + 0.94
    const wcRailRearZ = -2.82
    const wcRailFrontPt = new THREE.Vector3(-0.44, wcRailY, -4.18)
    const wcRailBendInPt = new THREE.Vector3(-0.46, wcRailY, wcRailRearZ - 0.11)
    const wcRailCornerCtrl = new THREE.Vector3(-0.46, wcRailY, wcRailRearZ)
    const wcRailBendOutPt = new THREE.Vector3(-0.57, wcRailY, wcRailRearZ)
    const wcRailBackrestPt = new THREE.Vector3(-0.74, wcRailY, wcRailRearZ)

    const wcRailPath = new THREE.CurvePath()
    wcRailPath.add(new THREE.LineCurve3(wcRailBackrestPt, wcRailBendOutPt))
    wcRailPath.add(new THREE.QuadraticBezierCurve3(wcRailBendOutPt, wcRailCornerCtrl, wcRailBendInPt))
    wcRailPath.add(new THREE.LineCurve3(wcRailBendInPt, wcRailFrontPt))

    const wcCurvedRail = new THREE.Mesh(track(new THREE.TubeGeometry(wcRailPath, 44, 0.017, 10, false)), materials.pole)
    wcGroup.add(wcCurvedRail)

    // Clean curved downward support leg branching off the transverse rail vertically into the wheel-well top deck
    const wcBranchPt = new THREE.Vector3(-0.56, wcRailY, wcRailRearZ)
    const wcSupportLegCurve = new THREE.CubicBezierCurve3(
        wcBranchPt.clone(),
        new THREE.Vector3(-0.595, wcRailY - 0.005, wcRailRearZ),
        new THREE.Vector3(-0.61, wcRailY - 0.05, wcRailRearZ),
        new THREE.Vector3(-0.61, floorY + 0.735, wcRailRearZ)
    )
    const wcSupportLeg = new THREE.Mesh(track(new THREE.TubeGeometry(wcSupportLegCurve, 20, 0.017, 10, false)), materials.pole)
    wcGroup.add(wcSupportLeg)

    const wcBranchJoint = new THREE.Mesh(track(new THREE.SphereGeometry(0.0185, 10, 10)), materials.pole)
    wcBranchJoint.position.copy(wcBranchPt)
    wcGroup.add(wcBranchJoint)

    const wcFrontJointCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.048, 12)), materials.pole)
    wcFrontJointCollar.position.copy(wcRailFrontPt)
    wcGroup.add(wcFrontJointCollar)

    const wcSupportFlange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.03, 0.016, 12)), materials.darkMetal)
    wcSupportFlange.position.set(-0.61, floorY + 0.752, wcRailRearZ)
    wcGroup.add(wcSupportFlange)

    const wcBackrestFlange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.028, 0.018, 12)), materials.darkMetal)
    wcBackrestFlange.rotation.z = Math.PI * 0.5
    wcBackrestFlange.position.set(-0.676, wcRailY, wcRailRearZ)
    wcGroup.add(wcBackrestFlange)

    // Vertical orange-yellow front-left stanchion pole positioned outward to open the forward aisle sightline
    const frontLeftStanchion = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, ceilingY - floorY, 12)),
        materials.pole
    )
    frontLeftStanchion.position.set(-0.44, (ceilingY + floorY) * 0.5, -4.18)
    wcGroup.add(frontLeftStanchion)

    // Upper horizontal orange crossbar & curved T-connector joint on the front-left stanchion
    for (const cy of [floorY + 1.38]) {
        const connector = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.056, 12)), materials.pole)
        connector.position.set(-0.44, cy, -4.18)
        wcGroup.add(connector)

        const crossbar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 10)), materials.pole)
        crossbar.rotation.z = Math.PI * 0.5
        crossbar.position.set(-0.59, cy, -4.18)
        wcGroup.add(crossbar)
    }

    root.add(wcGroup)

    // 8. UPPER-LEFT ORANGE-BROWN METAL OVERHEAD GRAB RAIL & MOLDED YELLOW TRIANGULAR HAND STRAPS (FROM CLOSE-UP PHOTO!)
    const leftOverheadRail = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, 5.1, 16)),
        materials.overheadRailBrown
    )
    leftOverheadRail.rotation.x = Math.PI * 0.5
    leftOverheadRail.position.set(-0.34, ceilingY - 0.145, -3.2)
    root.add(leftOverheadRail)

    for (const hz of [-5.2, -3.8, -2.2, -0.8]) {
        const peg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 10)), materials.overheadRailBrown)
        peg.position.set(-0.34, ceilingY - 0.075, hz)
        root.add(peg)

        // Molded cylindrical sleeve collar along the overhead orange-brown metal rail
        const collar = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.023, 0.023, 0.055, 16)),
            materials.overheadRailBrown
        )
        collar.rotation.x = Math.PI * 0.5
        collar.position.set(-0.34, ceilingY - 0.145, hz)
        root.add(collar)
    }

    // Shared extruded molded yellow triangular handle geometry with rounded corners & inner arch
    const moldedHandleGeo = track(new THREE.ExtrudeGeometry(createMoldedHandStrapShape(), {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.0045,
        bevelSize: 0.004,
        bevelSegments: 4,
    }))
    moldedHandleGeo.translate(0, 0, -0.007)

    const strapRailLoopGeo = track(new THREE.TorusGeometry(0.023, 0.0065, 10, 18))
    const strapCollarGeo = track(new THREE.BoxGeometry(0.026, 0.044, 0.02))
    const strapLegGeo = track(new THREE.BoxGeometry(0.007, 0.046, 0.012))
    const screwWellGeo = track(new THREE.CylinderGeometry(0.0068, 0.0068, 0.004, 14))
    const screwHeadGeo = track(new THREE.CylinderGeometry(0.0052, 0.0052, 0.005, 12))

    // 5 molded triangular yellow plastic bus hand straps hung via dark grey looped straps along the rail
    for (const sz of [-2.18, -2.68, -3.18, -3.72, -4.25]) {
        const strapUnit = new THREE.Group()
        strapUnit.position.set(-0.34, ceilingY - 0.145, sz)

        // Dark grey strap loop wrapping cleanly around the orange-brown overhead rail
        const railLoop = new THREE.Mesh(strapRailLoopGeo, materials.strapDarkGrey)
        railLoop.rotation.y = Math.PI * 0.5
        strapUnit.add(railLoop)

        // Molded dark grey strap sleeve collar below the rail
        const collar = new THREE.Mesh(strapCollarGeo, materials.strapDarkGrey)
        collar.position.set(0, -0.042, 0)
        strapUnit.add(collar)

        // Twin angled dark grey webbing legs entering the top slot of the yellow handle
        for (const side of [-1, 1]) {
            const leg = new THREE.Mesh(strapLegGeo, materials.strapDarkGrey)
            leg.rotation.z = side * 0.14
            leg.position.set(side * 0.0065, -0.078, 0)
            strapUnit.add(leg)
        }

        // Molded triangular yellow plastic handle with rounded corners
        const handleMesh = new THREE.Mesh(moldedHandleGeo, materials.strapYellow)
        handleMesh.position.set(0, -0.156, 0)
        strapUnit.add(handleMesh)

        // Recessed dark screw near the top apex on both front & rear faces of the molded handle
        for (const zSign of [1, -1]) {
            const screwWell = new THREE.Mesh(screwWellGeo, materials.darkMetal)
            screwWell.rotation.x = Math.PI * 0.5
            screwWell.position.set(0, -0.11, zSign * 0.0102)
            strapUnit.add(screwWell)

            const screwHead = new THREE.Mesh(screwHeadGeo, materials.strapScrew)
            screwHead.rotation.x = Math.PI * 0.5
            screwHead.position.set(0, -0.11, zSign * 0.0108)
            strapUnit.add(screwHead)
        }

        root.add(strapUnit)
    }

    // 9 & 10. RIGHT-HAND CORRIDOR (+X): DARK-GREY LOWER PANELING, STAIRCASE WITH ORANGE-YELLOW STEP EDGES,
    // CURVED FROSTED-GLASS DIVIDER, TRANSPARENT CAB GLASS PANELS, UPPER WOOD-GRAIN WALL & CURVED HANDRAILS
    const rightCorridorGroup = new THREE.Group()
    const wallX = 0.36

    // Helper: extrudes a 2D (zWorld, yWorld) profile along the right corridor wall facing the center aisle (-X)
    const extrudeRightCorridorWall = (shape, depth, xFront, material, bevel = 0.003) => {
        const geo = track(new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: bevel > 0,
            bevelThickness: bevel,
            bevelSize: bevel,
            bevelSegments: 2,
        }))
        const mesh = new THREE.Mesh(geo, material)
        mesh.rotation.y = -Math.PI * 0.5
        mesh.position.set(xFront + depth, 0, 0)
        return mesh
    }

    // A. Contoured dark-grey lower paneling spanning from bottom of Step 1 (z = -2.13) forward along the cab screen (z = -4.42)
    const mainLowerPanelShape = new THREE.Shape()
    mainLowerPanelShape.moveTo(-4.42, floorY)
    mainLowerPanelShape.lineTo(-2.13, floorY)
    mainLowerPanelShape.lineTo(-2.13, floorY + 0.15)
    mainLowerPanelShape.quadraticCurveTo(-2.38, floorY + 0.28, -2.76, floorY + 0.64)
    mainLowerPanelShape.lineTo(-4.26, floorY + 0.84)
    mainLowerPanelShape.quadraticCurveTo(-4.38, floorY + 0.87, -4.42, floorY + 0.94)
    mainLowerPanelShape.closePath()
    rightCorridorGroup.add(extrudeRightCorridorWall(mainLowerPanelShape, 0.055, wallX - 0.01, materials.glossCharcoal, 0.006))

    // Matte-black window-sill seal along the sloped top edge of the dark-grey lower cab wall
    const sillCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wallX + 0.008, floorY + 0.93, -4.41),
        new THREE.Vector3(wallX + 0.008, floorY + 0.84, -4.24),
        new THREE.Vector3(wallX + 0.008, floorY + 0.74, -3.5),
        new THREE.Vector3(wallX + 0.008, floorY + 0.64, -2.76),
    ])
    const sillTrim = new THREE.Mesh(track(new THREE.TubeGeometry(sillCurve, 20, 0.018, 8, false)), materials.rubberSeal)
    rightCorridorGroup.add(sillTrim)

    // Forward molded dark-grey cab door skirt (z = -5.42..-4.44) kept sleek below clear acrylic cockpit screen
    const cabDoorShape = new THREE.Shape()
    cabDoorShape.moveTo(-5.42, floorY)
    cabDoorShape.lineTo(-4.44, floorY)
    cabDoorShape.lineTo(-4.44, floorY + 0.84)
    cabDoorShape.lineTo(-5.42, floorY + 0.86)
    cabDoorShape.closePath()
    rightCorridorGroup.add(extrudeRightCorridorWall(cabDoorShape, 0.048, 0.35, materials.glossCharcoal, 0.005))

    // Subtle recessed vertical door relief inset & driver-notice plaque on the forward cab door
    const cabDoorInset = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.44, 0.42)), materials.darkDash)
    cabDoorInset.position.set(0.344, floorY + 0.42, -4.88)
    rightCorridorGroup.add(cabDoorInset)

    const cabNoticeStrip = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.054)), materials.cabNotice)
    cabNoticeStrip.rotation.y = -Math.PI * 0.5
    cabNoticeStrip.position.set(0.341, floorY + 0.78, -4.86)
    rightCorridorGroup.add(cabNoticeStrip)

    // Sweeping curved clear acrylic cockpit partition rising above the forward cab skirt (matching photo 2!)
    const cockpitAcrylicShape = new THREE.Shape()
    cockpitAcrylicShape.moveTo(-5.46, floorY + 0.86)
    cockpitAcrylicShape.lineTo(-4.44, floorY + 0.84)
    cockpitAcrylicShape.lineTo(-4.44, ceilingY - 0.22)
    cockpitAcrylicShape.quadraticCurveTo(-4.88, ceilingY - 0.24, -5.24, floorY + 1.48)
    cockpitAcrylicShape.quadraticCurveTo(-5.42, floorY + 1.18, -5.46, floorY + 0.86)
    cockpitAcrylicShape.closePath()
    rightCorridorGroup.add(extrudeRightCorridorWall(cockpitAcrylicShape, 0.01, 0.368, materials.acrylicPartition, 0))

    // Crisp luminous top acrylic edge highlight sweeping down toward the driver's front dash
    const acrylicRimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.368, ceilingY - 0.22, -4.44),
        new THREE.Vector3(0.37, ceilingY - 0.26, -4.82),
        new THREE.Vector3(0.374, floorY + 1.5, -5.22),
        new THREE.Vector3(0.378, floorY + 1.14, -5.42),
        new THREE.Vector3(0.38, floorY + 0.86, -5.46),
    ])
    const acrylicTopEdge = new THREE.Mesh(
        track(new THREE.TubeGeometry(acrylicRimCurve, 24, 0.0055, 8, false)),
        materials.acrylicEdge
    )
    rightCorridorGroup.add(acrylicTopEdge)

    // B. Two solid grey & black combination metal panels separating the front cab (z = -4.40..-3.59 and z = -3.57..-2.77)
    const glassTopY = ceilingY - 0.21
    const sillYAt = (z) => floorY + 0.64 + ((-2.76 - z) / (-2.76 - -4.40)) * 0.22

    for (const [zFront, zRear] of [[-4.39, -3.59], [-3.565, -2.77]]) {
        const yBotFront = sillYAt(zFront)
        const yBotRear = sillYAt(zRear)

        // Main solid non-reflective grey powder-coated metal backing panel
        const metalPanelShape = new THREE.Shape()
        metalPanelShape.moveTo(zFront, yBotFront)
        metalPanelShape.lineTo(zRear, yBotRear)
        metalPanelShape.lineTo(zRear, glassTopY)
        metalPanelShape.lineTo(zFront, glassTopY)
        metalPanelShape.closePath()
        rightCorridorGroup.add(extrudeRightCorridorWall(metalPanelShape, 0.022, wallX + 0.004, materials.cabMetalGrey, 0))

        // Matte-black metal upper fascia band across the top of each partition bay
        const upperBlackShape = new THREE.Shape()
        upperBlackShape.moveTo(zFront + 0.012, glassTopY - 0.24)
        upperBlackShape.lineTo(zRear - 0.012, glassTopY - 0.24)
        upperBlackShape.lineTo(zRear - 0.012, glassTopY - 0.01)
        upperBlackShape.lineTo(zFront + 0.012, glassTopY - 0.01)
        upperBlackShape.closePath()
        rightCorridorGroup.add(extrudeRightCorridorWall(upperBlackShape, 0.006, wallX + 0.001, materials.cabMetalBlack, 0))
    }

    // Slim dark vertical metal-panel seam & forward cab screen frame post
    const midGlassSeam = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.028, glassTopY - sillYAt(-3.58), 0.022)),
        materials.ledMatteBlack
    )
    midGlassSeam.position.set(wallX + 0.012, (glassTopY + sillYAt(-3.58)) * 0.5, -3.578)
    rightCorridorGroup.add(midGlassSeam)

    const frontGlassPost = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.042, glassTopY - (floorY + 0.9), 0.042)),
        materials.ledMatteBlack
    )
    frontGlassPost.position.set(wallX + 0.01, (glassTopY + floorY + 0.9) * 0.5, -4.405)
    rightCorridorGroup.add(frontGlassPost)

    // Black cab-door latch handle & small circular red permit disc on the forward cab panel
    const cabLatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.14, 0.056)), materials.ledMatteBlack)
    cabLatch.position.set(wallX + 0.002, 0.02, -4.33)
    rightCorridorGroup.add(cabLatch)

    const redPermitDisc = new THREE.Mesh(track(new THREE.CircleGeometry(0.024, 14)), materials.wheelchairRed)
    redPermitDisc.rotation.y = -Math.PI * 0.5
    redPermitDisc.position.set(wallX - 0.001, -0.14, -4.28)
    rightCorridorGroup.add(redPermitDisc)

    // Brushed metallic-silver angled cab header fascia & matte-black upper frame above the transparent glass panels
    const cabBlackTopFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.09, 1.72)), materials.ledMatteBlack)
    cabBlackTopFrame.position.set(wallX + 0.035, ceilingY - 0.155, -3.6)
    rightCorridorGroup.add(cabBlackTopFrame)

    const cabSilverHeader = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.115, 1.68)), materials.silverRail)
    cabSilverHeader.rotation.z = 0.34
    cabSilverHeader.position.set(wallX - 0.005, ceilingY - 0.175, -3.59)
    rightCorridorGroup.add(cabSilverHeader)

    // C. Inclined matte-black structural post & sweeping curved frosted-glass divider beside the cab glass (exact photo!)
    const postCurve = new THREE.LineCurve3(
        new THREE.Vector3(wallX + 0.012, floorY + 0.14, -2.47),
        new THREE.Vector3(wallX + 0.012, ceilingY - 0.12, -2.76)
    )
    const inclinedBlackPost = new THREE.Mesh(
        track(new THREE.TubeGeometry(postCurve, 8, 0.034, 10, false)),
        materials.ledMatteBlack
    )
    rightCorridorGroup.add(inclinedBlackPost)

    const frostedShape = new THREE.Shape()
    frostedShape.moveTo(-2.47, floorY + 0.16)
    frostedShape.lineTo(-2.75, ceilingY - 0.16)
    frostedShape.lineTo(-2.66, ceilingY - 0.16)
    frostedShape.bezierCurveTo(-2.44, 0.44, -2.23, -0.22, -2.17, floorY + 0.14)
    frostedShape.closePath()
    rightCorridorGroup.add(extrudeRightCorridorWall(frostedShape, 0.014, wallX + 0.002, materials.frostedGlass, 0.002))

    // Two round orange-yellow glass-clamping button discs bolted onto the curved frosted-glass divider
    const clampDiscGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 0.024, 16))
    for (const [dy, dz] of [[0.36, -2.57], [-0.34, -2.34]]) {
        const disc = new THREE.Mesh(clampDiscGeo, materials.pole)
        disc.rotation.z = Math.PI * 0.5
        disc.position.set(wallX + 0.006, dy, dz)
        rightCorridorGroup.add(disc)
    }

    // Bolted black steel upper bracket plate with two silver bolt heads at top of stairwell opening (exact photo detail!)
    const upperBracketPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.22, 0.24)), materials.ledMatteBlack)
    upperBracketPlate.position.set(wallX + 0.045, ceilingY - 0.22, -2.56)
    rightCorridorGroup.add(upperBracketPlate)
    for (const by of [ceilingY - 0.17, ceilingY - 0.26]) {
        const bolt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 8)), materials.silverRail)
        bolt.rotation.z = Math.PI * 0.5
        bolt.position.set(wallX + 0.022, by, -2.51)
        rightCorridorGroup.add(bolt)
    }

    // D. Staircase ascending from the open bottom entrance (z = -2.14) with warm orange-yellow step edges
    const stepCount = 7
    const stepStartZ = -2.14
    const stepDepth = 0.235
    const stepRise = 0.225

    for (let i = 0; i < stepCount; i++) {
        // Keep upper steps tucked cleanly behind the angled cab bulkhead so the transparent cab glass stays unobstructed
        const stepLeftX = i < 3 ? wallX + 0.03 : wallX + 0.2 + (i - 3) * 0.04
        const stepRightX = halfW - 0.03
        const stepW = stepRightX - stepLeftX
        const stepCX = (stepLeftX + stepRightX) * 0.5
        const treadTopY = floorY + (i + 1) * stepRise
        const riserFrontZ = stepStartZ - i * stepDepth

        const stepBlock = new THREE.Mesh(
            track(new THREE.BoxGeometry(stepW, stepRise, stepDepth + 0.03)),
            materials.darkDash
        )
        stepBlock.position.set(stepCX, treadTopY - stepRise * 0.5, riserFrontZ - stepDepth * 0.5)
        rightCorridorGroup.add(stepBlock)

        // Warm orange-yellow anti-slip step nosing edge along the front lip of each tread
        const nosing = new THREE.Mesh(
            track(new THREE.BoxGeometry(stepW - 0.01, 0.02, 0.028)),
            materials.stepEdgeOrange
        )
        nosing.position.set(stepCX, treadTopY - 0.008, riserFrontZ - 0.008)
        rightCorridorGroup.add(nosing)
    }

    // Angled dark stairwell front enclosure wall separating the ascending stairs from the sunlit driver's cab
    const stairCabDivider = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.86, ceilingY - floorY, 0.045)),
        materials.darkDash
    )
    stairCabDivider.rotation.y = -0.38
    stairCabDivider.position.set(0.8, (ceilingY + floorY) * 0.5, -2.96)
    rightCorridorGroup.add(stairCabDivider)

    // E. Curved dark-charcoal inner stairwell stringer arch & upper horizontal wood-grain wall beneath off-white ceiling
    const stairRearWallZ = -1.78
    const stairRearBulkhead = new THREE.Mesh(
        track(new THREE.BoxGeometry(halfW - wallX, 1.34, 0.06)),
        materials.darkDash
    )
    stairRearBulkhead.position.set((halfW + wallX) * 0.5, floorY + 0.67, stairRearWallZ)
    rightCorridorGroup.add(stairRearBulkhead)

    // Sweeping dark-charcoal curved arch below the upper wood-grain wall on the stairwell cheek
    const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wallX + 0.02, -0.35, -1.76),
        new THREE.Vector3(wallX + 0.02, 0.14, -1.84),
        new THREE.Vector3(wallX + 0.02, 0.34, -2.06),
        new THREE.Vector3(wallX + 0.02, 0.30, -2.38),
    ])
    const darkStringerArch = new THREE.Mesh(
        track(new THREE.TubeGeometry(archCurve, 20, 0.052, 10, false)),
        materials.tvBezelBlack
    )
    rightCorridorGroup.add(darkStringerArch)

    // Upper horizontal oak wood-grain wall above the staircase & rear right corridor beneath the matte off-white ceiling
    const upperWoodShape = new THREE.Shape()
    upperWoodShape.moveTo(-2.42, 0.31)
    upperWoodShape.quadraticCurveTo(-2.06, 0.37, -1.8, 0.16)
    upperWoodShape.lineTo(-0.85, 0.16)
    upperWoodShape.lineTo(-0.85, ceilingY - 0.04)
    upperWoodShape.lineTo(-2.42, ceilingY - 0.04)
    upperWoodShape.closePath()
    rightCorridorGroup.add(extrudeRightCorridorWall(upperWoodShape, 0.035, wallX + 0.01, materials.woodWall, 0.002))

    // Lower dark-grey paneling continuing rearward behind the staircase entrance (z = -1.78..+0.85)
    const rearRightLower = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.05, 1.28, 2.63)),
        materials.glossCharcoal
    )
    rearRightLower.position.set(wallX + 0.02, floorY + 0.64, (-1.78 + 0.85) * 0.5)
    rightCorridorGroup.add(rearRightLower)

    const stairOakBack = new THREE.Mesh(track(new THREE.PlaneGeometry(2.2, 1.5)), materials.woodWall)
    stairOakBack.rotation.y = -Math.PI * 0.5
    stairOakBack.position.set(halfW - 0.02, ceilingY - 0.55, -2.4)
    rightCorridorGroup.add(stairOakBack)

    // F. FIVE SCULPTED CURVED & VERTICAL ORANGE-YELLOW METAL HANDRAILS (exact match to right-side reference photo!)
    // 1. Main sweeping staircase outer curved stanchion running along the frosted-glass divider up to ceiling
    const mainStairRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.348, floorY + 0.04, -2.14),
        new THREE.Vector3(0.345, floorY + 0.36, -2.16),
        new THREE.Vector3(0.342, -0.22, -2.26),
        new THREE.Vector3(0.342, 0.36, -2.46),
        new THREE.Vector3(0.348, ceilingY - 0.25, -2.61),
        new THREE.Vector3(0.37, ceilingY - 0.05, -2.44),
    ])
    const mainStairRail = new THREE.Mesh(
        track(new THREE.TubeGeometry(mainStairRailCurve, 32, 0.02, 12, false)),
        materials.pole
    )
    rightCorridorGroup.add(mainStairRail)

    // Molded upper T-collar & ceiling header anchor arm on the main staircase stanchion
    const upperStairCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.027, 0.027, 0.065, 12)), materials.pole)
    upperStairCollar.rotation.x = -0.35
    upperStairCollar.position.set(0.35, ceilingY - 0.24, -2.6)
    rightCorridorGroup.add(upperStairCollar)

    const upperHeaderBrace = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.017, 0.14, 10)), materials.pole)
    upperHeaderBrace.rotation.z = Math.PI * 0.5
    upperHeaderBrace.position.set(0.39, ceilingY - 0.2, -2.63)
    rightCorridorGroup.add(upperHeaderBrace)

    // 2. Curved orange-yellow handrail arching along the upper wood-grain wall with twin circular wall-flange brackets
    const upperWoodRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.355, ceilingY - 0.16, -2.5),
        new THREE.Vector3(0.34, ceilingY - 0.18, -2.36),
        new THREE.Vector3(0.325, ceilingY - 0.06, -2.14),
        new THREE.Vector3(0.325, ceilingY - 0.14, -1.86),
        new THREE.Vector3(0.33, ceilingY - 0.28, -1.52),
    ])
    const upperWoodRail = new THREE.Mesh(
        track(new THREE.TubeGeometry(upperWoodRailCurve, 28, 0.019, 12, false)),
        materials.pole
    )
    rightCorridorGroup.add(upperWoodRail)

    const wallFlangeGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 14))
    for (const [wy, wz] of [[ceilingY - 0.08, -2.14], [ceilingY - 0.15, -1.86]]) {
        const bracketCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.325, wy, wz),
            new THREE.Vector3(0.345, wy - 0.055, wz + 0.02),
            new THREE.Vector3(wallX + 0.008, wy - 0.065, wz + 0.03),
        ])
        const standOff = new THREE.Mesh(track(new THREE.TubeGeometry(bracketCurve, 10, 0.013, 8, false)), materials.pole)
        rightCorridorGroup.add(standOff)

        const flange = new THREE.Mesh(wallFlangeGeo, materials.pole)
        flange.rotation.z = Math.PI * 0.5
        flange.position.set(wallX + 0.008, wy - 0.065, wz + 0.03)
        rightCorridorGroup.add(flange)

        const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.042, 10)), materials.pole)
        collar.rotation.x = Math.PI * 0.5
        collar.position.set(0.325, wy, wz)
        rightCorridorGroup.add(collar)
    }

    // 3. Long diagonal corridor handrail sweeping forward along dark-grey lower paneling & rising vertically up front cab glass
    const lowerJointCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.027, 0.027, 0.068, 12)), materials.pole)
    lowerJointCollar.position.set(0.346, floorY + 0.18, -2.15)
    rightCorridorGroup.add(lowerJointCollar)

    const longCorridorRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.342, floorY + 0.18, -2.16),
        new THREE.Vector3(0.315, floorY + 0.23, -2.36),
        new THREE.Vector3(0.312, floorY + 0.52, -3.35),
        new THREE.Vector3(0.31, floorY + 0.78, -4.3),
        new THREE.Vector3(0.305, floorY + 0.92, -4.41),
        new THREE.Vector3(0.305, 0.15, -4.41),
        new THREE.Vector3(0.308, ceilingY - 0.34, -4.4),
        new THREE.Vector3(0.355, ceilingY - 0.28, -4.36),
    ])
    const longCorridorRail = new THREE.Mesh(
        track(new THREE.TubeGeometry(longCorridorRailCurve, 40, 0.018, 12, false)),
        materials.pole
    )
    rightCorridorGroup.add(longCorridorRail)

    // Mid-span orange support bracket along lower cab wall + black mid-post sleeve on vertical cab stanchion
    const midWallBracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.028, 0.05)), materials.pole)
    midWallBracket.position.set(0.335, floorY + 0.52, -3.35)
    rightCorridorGroup.add(midWallBracket)

    const frontPostGrip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10)), materials.ledMatteBlack)
    frontPostGrip.position.set(0.305, -0.02, -4.41)
    rightCorridorGroup.add(frontPostGrip)

    // 4. Inclined D-loop orange-yellow grab handle mounted parallel to the black structural post on the rear cab glass
    const glassGrabLoopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wallX + 0.008, ceilingY - 0.3, -2.79),
        new THREE.Vector3(0.308, ceilingY - 0.31, -2.86),
        new THREE.Vector3(0.305, 0.14, -2.76),
        new THREE.Vector3(0.308, floorY + 0.72, -2.62),
        new THREE.Vector3(wallX + 0.008, floorY + 0.71, -2.55),
    ])
    const glassGrabLoop = new THREE.Mesh(
        track(new THREE.TubeGeometry(glassGrabLoopCurve, 24, 0.017, 10, false)),
        materials.pole
    )
    rightCorridorGroup.add(glassGrabLoop)

    // 5. Horizontal orange-yellow grab handle beneath the red driver-notice plaque on the forward cab door
    const cabDoorBarCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.34, floorY + 0.76, -4.53),
        new THREE.Vector3(0.295, floorY + 0.76, -4.58),
        new THREE.Vector3(0.295, floorY + 0.78, -5.06),
        new THREE.Vector3(0.34, floorY + 0.78, -5.12),
    ])
    const cabDoorBar = new THREE.Mesh(
        track(new THREE.TubeGeometry(cabDoorBarCurve, 16, 0.016, 10, false)),
        materials.pole
    )
    rightCorridorGroup.add(cabDoorBar)

    // 10B. DRIVER'S COCKPIT BEHIND CLEAR ACRYLIC PARTITION: WRAPAROUND DASHBOARD, GLOWING CLUSTER,
    // TELEMETRY SCREEN, 3-SPOKE STEERING WHEEL, DRIVER SEAT & BLUE-LIT "$10.2" FARE BOX + OCTOPUS READER
    const cockpitGroup = new THREE.Group()

    // Wraparound dark-charcoal driver dashboard console & raised instrument binnacle hood
    const driverDashBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.68, 0.56)), materials.darkDash)
    driverDashBase.position.set(0.8, floorY + 0.44, -5.56)
    cockpitGroup.add(driverDashBase)

    const dashBinnacleHood = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.24, 0.34)), materials.glossCharcoal)
    dashBinnacleHood.position.set(0.77, floorY + 0.9, -5.46)
    cockpitGroup.add(dashBinnacleHood)

    // Glowing cyan-blue illuminated driver instrument cluster behind the steering wheel
    const driverInstrumentCluster = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.46, 0.175)),
        materials.driverDashboardFace
    )
    driverInstrumentCluster.position.set(0.77, floorY + 0.91, -5.285)
    driverInstrumentCluster.rotation.set(-0.34, -0.16, 0, 'YXZ')
    cockpitGroup.add(driverInstrumentCluster)

    // Upper-right glowing cyan-white cockpit CCTV / telemetry monitor (visible above steering wheel in photo 2!)
    const cockpitScreenGroup = new THREE.Group()
    cockpitScreenGroup.position.set(0.99, floorY + 1.12, -5.44)
    cockpitScreenGroup.rotation.set(-0.08, -0.36, 0, 'YXZ')
    const cockpitScreenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.155, 0.022)), materials.tvBezelBlack)
    cockpitScreenGroup.add(cockpitScreenFrame)
    const cockpitScreenPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.215, 0.132)), materials.cockpitScreenFace)
    cockpitScreenPlane.position.set(0, 0, 0.013)
    cockpitScreenGroup.add(cockpitScreenPlane)
    const cockpitScreenStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.01, 0.012, 0.14, 8)), materials.darkMetal)
    cockpitScreenStem.position.set(0, -0.12, -0.01)
    cockpitScreenGroup.add(cockpitScreenStem)
    cockpitGroup.add(cockpitScreenGroup)

    // Detailed 3-spoke KMB bus steering wheel, center boss hub & tilted steering column
    const steeringGroup = new THREE.Group()
    steeringGroup.position.set(0.77, floorY + 0.93, -5.12)
    steeringGroup.rotation.set(0.84, -0.14, 0, 'YXZ')

    const steeringRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.21, 0.019, 12, 28)), materials.rubberSeal)
    steeringGroup.add(steeringRim)

    const steeringHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.064, 0.044, 16)), materials.darkDash)
    steeringHub.rotation.x = Math.PI * 0.5
    steeringGroup.add(steeringHub)

    for (const angle of [0, Math.PI, Math.PI * 1.5]) {
        const spoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.026, 0.018)), materials.darkMetal)
        spoke.position.set(Math.cos(angle) * 0.105, Math.sin(angle) * 0.105, -0.004)
        spoke.rotation.z = angle
        steeringGroup.add(spoke)
    }

    const steeringColumn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.044, 0.34, 12)), materials.darkMetal)
    steeringColumn.rotation.x = Math.PI * 0.5
    steeringColumn.position.set(0, 0, -0.17)
    steeringGroup.add(steeringColumn)
    cockpitGroup.add(steeringGroup)

    // Driver's blue-lit electronic fare / Octopus controller mounted on the cockpit console behind the fare box
    const driverFareCtrlGroup = new THREE.Group()
    driverFareCtrlGroup.position.set(0.47, floorY + 0.98, -5.42)
    driverFareCtrlGroup.rotation.set(-0.22, -0.52, 0, 'YXZ')
    const driverFareCtrlBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.125, 0.085)), materials.darkDash)
    driverFareCtrlGroup.add(driverFareCtrlBox)
    const driverFareCtrlScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.16, 0.105)), materials.driverFareCtrlFace)
    driverFareCtrlScreen.position.set(0, 0, 0.045)
    driverFareCtrlGroup.add(driverFareCtrlScreen)
    cockpitGroup.add(driverFareCtrlGroup)

    // High-back dark ergonomic driver seat silhouette behind the steering wheel
    const driverSeatBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.68, 0.09)), materials.darkDash)
    driverSeatBack.position.set(0.82, floorY + 0.92, -4.46)
    driverSeatBack.rotation.x = -0.1
    cockpitGroup.add(driverSeatBack)
    const driverSeatHeadrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.2, 0.08)), materials.darkDash)
    driverSeatHeadrest.position.set(0.82, floorY + 1.32, -4.42)
    cockpitGroup.add(driverSeatHeadrest)

    // Overhead right cockpit status pod (green-lit display & status LEDs visible at top-right in photo 2!)
    const upperRightPod = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.14, 0.24)), materials.ledCreamFrame)
    upperRightPod.position.set(0.68, ceilingY - 0.26, -5.4)
    cockpitGroup.add(upperRightPod)
    const upperRightScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.14, 0.075)), materials.exitSign)
    upperRightScreen.position.set(0.66, ceilingY - 0.27, -5.275)
    cockpitGroup.add(upperRightScreen)

    rightCorridorGroup.add(cockpitGroup)

    // Electronic coin/fare box pedestal in front bay supporting the blue-lit "$10.2" fare terminals
    const farebox = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.84, 0.26)), materials.darkMetal)
    farebox.position.set(0.24, floorY + 0.42, -5.38)
    rightCorridorGroup.add(farebox)

    // Blue-lit dual Hong Kong KMB "$10.2" electronic fare box & Octopus card reader angled left toward the front entrance
    const paymentTerminalGroup = new THREE.Group()
    paymentTerminalGroup.position.set(0.13, floorY + 0.98, -5.28)
    paymentTerminalGroup.rotation.set(-0.18, -0.78, 0, 'YXZ')

    // Angled dark mounting plate strictly behind both readers
    const mountPlate = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.33, 0.2, 0.018)),
        materials.paymentMountBracket
    )
    mountPlate.position.set(0, -0.02, -0.064)
    paymentTerminalGroup.add(mountPlate)

    // 1. Left unit: light-grey KMB e-payment reader with blue-lit "$10.2" screen
    const epayGroup = new THREE.Group()
    epayGroup.position.set(-0.098, -0.014, 0)
    epayGroup.rotation.z = -0.02

    const epayW = 0.162
    const epayH = 0.26
    const epayBodyGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(epayW, epayH, 0.042, 0.042),
        { depth: 0.044, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 }
    ))
    const epayBody = new THREE.Mesh(epayBodyGeo, materials.tvBezelBlack)
    epayBody.position.set(0, 0, -0.046)
    epayGroup.add(epayBody)

    const epayFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(epayW, epayH)),
        materials.epaymentFace
    )
    epayFace.position.set(0, 0, 0.003)
    epayGroup.add(epayFace)

    // Orange top sign ("E-payment Available / 接受電子支付" with downward arrow) clipped atop the e-payment reader
    const epayTopSign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.152, 0.084)),
        materials.epaymentTopSign
    )
    epayTopSign.position.set(0.004, epayH * 0.5 + 0.036, -0.004)
    epayTopSign.rotation.x = 0.06
    epayGroup.add(epayTopSign)

    paymentTerminalGroup.add(epayGroup)

    // 2. Right unit: dark-bezeled stepped Octopus card reader with blue-lit "$10.2" / "$5.1" screen + orange Octopus sticker
    const octoGroup = new THREE.Group()
    octoGroup.position.set(0.086, 0.008, 0.002)
    octoGroup.rotation.z = -0.015

    const octoW = 0.196
    const octoH = 0.23
    const octoBodyGeo = track(new THREE.ExtrudeGeometry(
        createOctopusSteppedShape(octoW, octoH),
        { depth: 0.048, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 }
    ))
    const octoBody = new THREE.Mesh(octoBodyGeo, materials.tvBezelBlack)
    octoBody.position.set(0, 0, -0.05)
    octoGroup.add(octoBody)

    const octoFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(octoW, octoH)),
        materials.octopusFace
    )
    octoFace.position.set(0, 0, 0.003)
    octoGroup.add(octoFace)

    paymentTerminalGroup.add(octoGroup)
    rightCorridorGroup.add(paymentTerminalGroup)

    // Front entrance vertical yellow grab pole on far-left entrance doorway (matching photo 2!)
    const frontEntrancePole = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.02, 0.02, ceilingY - floorY - 0.18, 12)),
        materials.pole
    )
    frontEntrancePole.position.set(-0.92, (ceilingY + floorY) * 0.5 - 0.06, -5.56)
    rightCorridorGroup.add(frontEntrancePole)

    root.add(rightCorridorGroup)

    // 11. FRONT OVERHEAD BIG GLOSSY-BLACK LED DOT-MATRIX SHELL, TOP-LEFT CCTV, FLEET PLATE,
    // BOTTOM-CENTER RED STOP-BELL INDICATOR LIGHT & REARVIEW MIRROR (MATCHING IMAGES 1 & 2!)
    const ledPodGroup = new THREE.Group()
    ledPodGroup.position.set(0.02, ceilingY - 0.30, -5.40)
    ledPodGroup.rotation.set(0.04, 0, 0, 'YXZ')

    const outerPodW = 1.04
    const outerPodH = 0.295
    const blackShellW = 0.96
    const blackShellH = 0.255

    // Sculpted cool off-white molded ceiling collar wrapping cleanly around the big black LED shell
    // (strictly Z-separated layers: collar front = 0.000, black shell front = 0.022, recess = 0.028, LED = 0.033)
    const ledCreamGeo = track(new THREE.ExtrudeGeometry(
        createLowerLedPodShape(outerPodW, outerPodH),
        { depth: 0.08, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.009, bevelSegments: 3 }
    ))
    const ledCreamMesh = new THREE.Mesh(ledCreamGeo, materials.ledCreamFrame)
    ledCreamMesh.position.set(0, 0, -0.088)
    ledPodGroup.add(ledCreamMesh)

    // Big satin smoked-black rounded-trapezoid shell surrounding the dotted monitor (unified reflection with LED PCB)
    const ledBlackShellGeo = track(new THREE.ExtrudeGeometry(
        createLowerLedPodShape(blackShellW, blackShellH),
        { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }
    ))
    const ledBlackShellMesh = new THREE.Mesh(ledBlackShellGeo, materials.ledShellGlossBlack)
    ledBlackShellMesh.position.set(0, -0.002, 0.002)
    ledPodGroup.add(ledBlackShellMesh)

    // Recessed dark aperture & exact 6.4:1 (1024×160 padded 128×16 square-pitch) live dotted LED monitor
    const ledRecess = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.71, 0.116, 0.006)),
        materials.ledMatteBlack
    )
    ledRecess.position.set(0.01, 0.022, 0.027)
    ledPodGroup.add(ledRecess)

    const ledSignFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.10625)), materials.welcomeLed)
    ledSignFace.position.set(0.01, 0.022, 0.035)
    ledPodGroup.add(ledSignFace)

    // Bottom-center rounded-rectangle glowing red stop-bell indicator matching the upper-deck indicator lamp
    const bellLampGroup = new THREE.Group()
    bellLampGroup.position.set(0.01, -0.076, 0.024)

    const lowerStopLampGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.082, 0.041, 0.012, 0.012),
        { depth: 0.012, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0025, bevelSegments: 2 }
    ))
    const lowerStopLampHousing = new THREE.Mesh(lowerStopLampGeo, materials.lowerStopLampBody)
    lowerStopLampHousing.position.set(0, 0, 0.002)
    bellLampGroup.add(lowerStopLampHousing)

    const lowerStopLampFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.08, 0.039)),
        materials.lowerStopLampFace
    )
    lowerStopLampFace.position.set(0, 0, 0.0175)
    bellLampGroup.add(lowerStopLampFace)

    ledPodGroup.add(bellLampGroup)

    // Subtle tiny certification emblem on far-left of the big black shell + visible mounting screws (Image 1!)
    const ledMakerMark = new THREE.Mesh(track(new THREE.PlaneGeometry(0.034, 0.022)), materials.makerBadge)
    ledMakerMark.position.set(-0.39, 0.018, 0.027)
    ledPodGroup.add(ledMakerMark)

    const ledScrewHeadGeo = track(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 12))
    for (const [sx, sy] of [[-0.415, 0.082], [-0.185, -0.088], [0.225, -0.088]]) {
        const screw = new THREE.Mesh(ledScrewHeadGeo, materials.silverRail)
        screw.rotation.x = Math.PI * 0.5
        screw.position.set(sx, sy, 0.027)
        ledPodGroup.add(screw)
    }

    // Circular black dome CCTV camera mounted on the upper-left corner shoulder of the big black shell (Image 1 & 2!)
    const cctvGroup = new THREE.Group()
    const cctvBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.052, 0.044, 20)), materials.darkDash)
    cctvBase.rotation.x = Math.PI * 0.5
    cctvGroup.add(cctvBase)
    const cctvLensRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.032, 0.006, 8, 20)), materials.tvBezelBlack)
    cctvLensRim.position.set(0, 0, 0.022)
    cctvGroup.add(cctvLensRim)
    const cctvLens = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 16, 12)), materials.ledShellGlossBlack)
    cctvLens.position.set(0, 0, 0.016)
    cctvGroup.add(cctvLens)
    cctvGroup.position.set(-0.505, 0.092, 0.018)
    ledPodGroup.add(cctvGroup)

    root.add(ledPodGroup)

    // Cool-white molded front ceiling fascia panel to the left of the LED pod with "VT3493" fleet plate (Image 2!)
    const leftFrontFascia = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.24, 0.14)), materials.ledCreamFrame)
    leftFrontFascia.position.set(-0.74, ceilingY - 0.27, -5.5)
    root.add(leftFrontFascia)

    // 3D matte-plastic rounded-corner "VC 3277" fleet plate matching upper-deck style, kept at same position
    const lowerPlateRandX = (Math.random() - 0.5) * 0.018
    const lowerPlateRandY = (Math.random() - 0.5) * 0.008
    const lowerPlateRandTilt = (Math.random() - 0.5) * 0.032
    const lowerFleetPlateGroup = new THREE.Group()
    lowerFleetPlateGroup.position.set(-0.66 + lowerPlateRandX, ceilingY - 0.31 + lowerPlateRandY, -5.428)
    lowerFleetPlateGroup.rotation.set(0, 0, lowerPlateRandTilt)

    const lowerFleetPlateBackingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.216, 0.048, 0.008, 0.008),
        { depth: 0.0036, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2 }
    ))
    const lowerFleetPlateBacking = new THREE.Mesh(lowerFleetPlateBackingGeo, materials.lowerFleetPlateBody)
    lowerFleetPlateGroup.add(lowerFleetPlateBacking)

    const fleetPlateMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.216, 0.048)), materials.lowerFleetPlate)
    fleetPlateMesh.position.set(0, 0, 0.0054)
    lowerFleetPlateGroup.add(fleetPlateMesh)
    root.add(lowerFleetPlateGroup)

    // Small red warning label & green sign on the far-left entrance fascia
    const leftRedWarning = new THREE.Mesh(track(new THREE.PlaneGeometry(0.11, 0.036)), materials.leftRedWarning)
    leftRedWarning.position.set(-0.88, ceilingY - 0.34, -5.422)
    root.add(leftRedWarning)

    const leftGreenSignBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.105, 0.088, 0.02)), materials.darkMetal)
    leftGreenSignBox.position.set(-0.88, ceilingY - 0.42, -5.44)
    root.add(leftGreenSignBox)

    const leftGreenSign = new THREE.Mesh(track(new THREE.PlaneGeometry(0.098, 0.08)), materials.leftGreenSign)
    leftGreenSign.position.set(-0.88, ceilingY - 0.42, -5.428)
    root.add(leftGreenSign)

    // Rounded-rectangle black rearview mirror hanging right below the right side of the big LED shell (Image 2!)
    const mirrorGroup = new THREE.Group()
    mirrorGroup.position.set(0.24, ceilingY - 0.56, -5.32)
    mirrorGroup.rotation.y = -0.18

    const mirrorStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8)), materials.darkMetal)
    mirrorStem.position.set(0, 0.115, -0.01)
    mirrorGroup.add(mirrorStem)

    const mirrorHousingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.185, 0.145, 0.022, 0.022),
        { depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }
    ))
    const mirrorHousing = new THREE.Mesh(mirrorHousingGeo, materials.tvBezelBlack)
    mirrorHousing.position.set(0, 0, -0.022)
    mirrorGroup.add(mirrorHousing)

    const mirrorGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.162, 0.122)), materials.mirrorReflection)
    mirrorGlass.position.set(0, 0, 0.007)
    mirrorGroup.add(mirrorGlass)

    root.add(mirrorGroup)

    // Panoramic front windscreen & dark lower front dash bulkhead
    const frontDashH = 0.72
    const frontBulkhead = new THREE.Mesh(
        track(new THREE.BoxGeometry(halfW * 2, frontDashH, 0.14)),
        materials.darkDash
    )
    frontBulkhead.position.set(0, floorY + frontDashH * 0.5, frontZ)
    root.add(frontBulkhead)

    const frontGlassH = windowTopY - (floorY + frontDashH) + 0.1
    const frontGlass = new THREE.Mesh(
        track(new THREE.PlaneGeometry(halfW * 1.9, frontGlassH)),
        materials.windowGlass
    )
    frontGlass.position.set(0, floorY + frontDashH + frontGlassH * 0.5, frontZ + 0.02)
    root.add(frontGlass)

    const frontHeader = new THREE.Mesh(track(new THREE.BoxGeometry(halfW * 2, 0.32, 0.32)), materials.darkDash)
    frontHeader.position.set(0, ceilingY - 0.16, frontZ + 0.14)
    root.add(frontHeader)

    for (const side of [-1, 1]) {
        const aPillar = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.15, ceilingY - floorY, 0.18)),
            materials.darkDash
        )
        aPillar.position.set(side * (halfW - 0.06), (ceilingY + floorY) * 0.5, frontZ + 0.06)
        root.add(aPillar)
    }

    // 12. DOUBLE-LEAF GLASS DOORS: Front Entrance (-6.65..-5.55) & Middle Exit Door (-0.95..+0.85 for Viewpoint 2!)
    const addDoubleGlassDoor = ({ zStart, zEnd, showExitSign = false, showHandles = true }) => {
        const doorLen = zEnd - zStart
        const doorMid = (zStart + zEnd) * 0.5
        const doorTopY = ceilingY - 0.24
        const doorH = doorTopY - floorY
        const doorGroup = new THREE.Group()

        const leafLen = doorLen * 0.48
        for (const offset of [-doorLen * 0.25, doorLen * 0.25]) {
            const leafGlass = new THREE.Mesh(
                track(new THREE.PlaneGeometry(leafLen - 0.05, doorH - 0.16)),
                materials.windowGlass
            )
            leafGlass.rotation.y = Math.PI * 0.5
            leafGlass.position.set(-halfW + 0.02, floorY + doorH * 0.5, doorMid + offset)
            doorGroup.add(leafGlass)

            const leafKick = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.24, leafLen)), materials.darkMetal)
            leafKick.position.set(-halfW + 0.02, floorY + 0.12, doorMid + offset)
            doorGroup.add(leafKick)

            if (showHandles) {
                const doorHandle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 10)), materials.pole)
                doorHandle.position.set(-halfW + 0.075, floorY + 1.06, doorMid + offset * 0.45)
                doorGroup.add(doorHandle)
            }
        }

        const centerSeal = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, doorH, 0.055)), materials.rubberSeal)
        centerSeal.position.set(-halfW + 0.025, floorY + doorH * 0.5, doorMid)
        doorGroup.add(centerSeal)

        for (const jz of [zStart, zEnd]) {
            const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, doorH, 0.075)), materials.darkMetal)
            jamb.position.set(-halfW + 0.02, floorY + doorH * 0.5, jz)
            doorGroup.add(jamb)
        }

        const headerBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.24, doorLen + 0.12)), materials.darkDash)
        headerBox.position.set(-halfW + 0.1, ceilingY - 0.14, doorMid)
        doorGroup.add(headerBox)

        if (showExitSign) {
            const exitSignMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.12)), materials.exitSign)
            exitSignMesh.rotation.y = Math.PI * 0.5
            exitSignMesh.position.set(-halfW + 0.205, ceilingY - 0.14, doorMid)
            doorGroup.add(exitSignMesh)
        }

        const thresholdStrip = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.14, 0.01, doorLen)),
            materials.yellowFloorStripe
        )
        thresholdStrip.position.set(-halfW + 0.09, floorY + 0.006, doorMid)
        doorGroup.add(thresholdStrip)

        root.add(doorGroup)
    }

    // Detailed inward-gliding double-leaf entrance glass door matching KMB ATENU photo reference
    // (positioned directly ahead of the side sign box from z = -5.55 to -4.34)
    const addDetailedEntranceDoor = ({ zStart, zEnd }) => {
        const doorLen = zEnd - zStart
        const doorMid = (zStart + zEnd) * 0.5
        const doorTopY = ceilingY - 0.24
        const doorH = doorTopY - floorY
        const doorCenterY = floorY + doorH * 0.5
        const doorGroup = new THREE.Group()

        // Overhead dark mechanism header box spanning the door opening
        const headerBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.24, doorLen + 0.08)), materials.darkDash)
        headerBox.position.set(-halfW + 0.09, ceilingY - 0.14, doorMid)
        doorGroup.add(headerBox)

        // Outer black rubber & dark metal jambs framing the opening
        for (const jz of [zStart, zEnd]) {
            const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, doorH, 0.055)), materials.darkMetal)
            jamb.position.set(-halfW + 0.025, doorCenterY, jz)
            doorGroup.add(jamb)
        }

        // Twin full-height aluminum-framed glass door leaves (front leaf & rear leaf)
        const leafWidth = doorLen * 0.465
        const stileW = 0.042
        const railH = 0.055
        const glassW = leafWidth - stileW * 2
        const glassH = doorH - railH * 2 - 0.08
        const leafOffsets = [-doorLen * 0.24, doorLen * 0.24]

        for (let i = 0; i < leafOffsets.length; i++) {
            const leafZ = doorMid + leafOffsets[i]
            const leafGroup = new THREE.Group()
            leafGroup.position.set(-halfW + 0.03, doorCenterY, leafZ)

            // Full-height transparent glass pane
            const leafGlass = new THREE.Mesh(
                track(new THREE.PlaneGeometry(glassW, glassH)),
                materials.windowGlass
            )
            leafGlass.rotation.y = Math.PI * 0.5
            leafGroup.add(leafGlass)

            // Outer black rubber weatherstrip perimeter behind/around aluminum frame
            for (const sz of [-leafWidth * 0.5 - 0.006, leafWidth * 0.5 + 0.006]) {
                const edgeRubber = new THREE.Mesh(
                    track(new THREE.BoxGeometry(0.038, doorH - 0.04, 0.014)),
                    materials.rubberSeal
                )
                edgeRubber.position.set(0, 0, sz)
                leafGroup.add(edgeRubber)
            }

            // Brushed light-grey anodized aluminum vertical stiles (left & right of glass)
            for (const sz of [-(glassW + stileW) * 0.5, (glassW + stileW) * 0.5]) {
                const stile = new THREE.Mesh(
                    track(new THREE.BoxGeometry(0.036, doorH - 0.05, stileW)),
                    materials.doorFrameAluminum
                )
                stile.position.set(0.004, 0, sz)
                leafGroup.add(stile)
            }

            // Brushed light-grey anodized aluminum top & bottom rails
            const topRailBar = new THREE.Mesh(
                track(new THREE.BoxGeometry(0.036, railH, leafWidth)),
                materials.doorFrameAluminum
            )
            topRailBar.position.set(0.004, doorH * 0.5 - railH * 0.5 - 0.025, 0)
            leafGroup.add(topRailBar)

            const bottomRailBar = new THREE.Mesh(
                track(new THREE.BoxGeometry(0.038, railH + 0.08, leafWidth)),
                materials.doorFrameAluminum
            )
            bottomRailBar.position.set(0.004, -doorH * 0.5 + (railH + 0.08) * 0.5, 0)
            leafGroup.add(bottomRailBar)

            // Black ergonomic D-shaped grab handle on the meeting-edge stile (matching photo)
            const handleSideSign = i === 0 ? 1 : -1 // inward toward center meeting edge
            const handleZ = handleSideSign * (glassW * 0.5 + stileW * 0.45)
            const handleGroup = new THREE.Group()
            handleGroup.position.set(0.022, -0.02, handleZ)

            const handleBar = new THREE.Mesh(
                track(new THREE.BoxGeometry(0.016, 0.18, 0.018)),
                materials.glossCharcoal
            )
            handleBar.position.set(0.026, 0, 0)
            handleGroup.add(handleBar)

            for (const hy of [-0.085, 0.085]) {
                const standoff = new THREE.Mesh(
                    track(new THREE.BoxGeometry(0.034, 0.022, 0.018)),
                    materials.glossCharcoal
                )
                standoff.position.set(0.014, hy, 0)
                standoff.rotation.z = hy > 0 ? -0.35 : 0.35
                handleGroup.add(standoff)
            }
            leafGroup.add(handleGroup)

            doorGroup.add(leafGroup)
        }

        // Black vertical rubber center meeting seal between the two leaves
        const centerSeal = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.048, doorH - 0.02, 0.036)),
            materials.rubberSeal
        )
        centerSeal.position.set(-halfW + 0.032, doorCenterY, doorMid)
        doorGroup.add(centerSeal)

        // Vertical light-grey rotary door actuator pivot columns & overhead diagonal pneumatic arms
        const postGeo = track(new THREE.CylinderGeometry(0.026, 0.026, doorH - 0.04, 14))
        const collarGeo = track(new THREE.CylinderGeometry(0.034, 0.034, 0.055, 14))
        for (const [pz, dir] of [[zStart + 0.06, 1], [zEnd - 0.06, -1]]) {
            const pivotPost = new THREE.Mesh(postGeo, materials.doorFrameAluminum)
            pivotPost.position.set(-halfW + 0.078, doorCenterY, pz)
            doorGroup.add(pivotPost)

            for (const cy of [floorY + 0.035, doorTopY - 0.035]) {
                const collar = new THREE.Mesh(collarGeo, materials.darkMetal)
                collar.position.set(-halfW + 0.078, cy, pz)
                doorGroup.add(collar)
            }

            // Diagonal overhead pneumatic opener linkage bar connecting pivot column to top of door leaf
            const armLen = 0.24
            const openerArm = new THREE.Mesh(
                track(new THREE.BoxGeometry(0.02, 0.022, armLen)),
                materials.doorFrameAluminum
            )
            openerArm.position.set(-halfW + 0.064, doorTopY - 0.045, pz + dir * (armLen * 0.45))
            openerArm.rotation.y = dir * -0.22
            doorGroup.add(openerArm)
        }

        // Vertical white/red "緊握扶手" safety sticker on the front rotary pivot column (photo detail!)
        const postSticker = new THREE.Mesh(
            track(new THREE.PlaneGeometry(0.042, 0.19)),
            materials.doorPostSticker
        )
        postSticker.rotation.y = Math.PI * 0.5
        postSticker.position.set(-halfW + 0.105, floorY + 1.18, zStart + 0.06)
        doorGroup.add(postSticker)

        // Yellow safety threshold strip along the entrance floor
        const thresholdStrip = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.14, 0.01, doorLen)),
            materials.yellowFloorStripe
        )
        thresholdStrip.position.set(-halfW + 0.09, floorY + 0.006, doorMid)
        doorGroup.add(thresholdStrip)

        root.add(doorGroup)
    }

    addDoubleGlassDoor({ zStart: -6.65, zEnd: -5.55, showExitSign: false, showHandles: false })
    addDetailedEntranceDoor({ zStart: -5.55, zEnd: sideSignBoxFrontZ })
    addDoubleGlassDoor({ zStart: -0.95, zEnd: 0.85, showExitSign: true })

    // Modesty glass partitions & yellow stanchions + STOP bells flanking the Middle Exit Door
    for (const mz of [-0.99, 0.89]) {
        const modestyGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 1.18, 0.028)), materials.partitionGlass)
        modestyGlass.position.set(-0.9, floorY + 0.9, mz)
        root.add(modestyGlass)

        const modestyBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.34, 0.045)), materials.glossCharcoal)
        modestyBase.position.set(-0.9, floorY + 0.17, mz)
        root.add(modestyBase)

        const doorStanchion = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.018, 0.018, ceilingY - floorY, 12)),
            materials.pole
        )
        doorStanchion.position.set(-0.56, (ceilingY + floorY) * 0.5, mz)
        root.add(doorStanchion)

        const exitBell = createStopBellUnit(materials)
        exitBell.position.set(-0.54, floorY + 1.18, mz + (mz < 0 ? 0.025 : -0.025))
        exitBell.rotation.y = mz < 0 ? 0.35 : -0.35
        root.add(exitBell)
    }

    // 13. REAR RAISED LOWER SALOON (z = +1.35..+3.60) behind exit door & staircase
    const rearPlatform = new THREE.Mesh(
        track(new THREE.BoxGeometry(halfW * 2, 0.16, rearZ - 1.35)),
        materials.floor
    )
    rearPlatform.position.set(0, floorY + 0.08, (rearZ + 1.35) * 0.5)
    root.add(rearPlatform)

    const rearStepNosing = new THREE.Mesh(
        track(new THREE.BoxGeometry(halfW * 2, 0.022, 0.04)),
        materials.yellowFloorStripe
    )
    rearStepNosing.position.set(0, floorY + 0.16, 1.36)
    root.add(rearStepNosing)

    for (const z of [2.05, 2.9]) {
        for (const x of [-0.96, -0.54, 0.54, 0.96]) {
            const seat = createSeatAssembly({ materials, isPriority: false, showBackSticker: true })
            seat.position.set(x, 0.16, z)
            root.add(seat)
        }
    }

    // 14. Cool-White Ambient Cabin Lighting Rig + Subtle Blue Fare Box & Glowing Cockpit Dashboard Accents
    const hemiLight = new THREE.HemisphereLight(
        isLight ? 0xf4f8ff : 0xd8e6fb,
        isLight ? 0x626b78 : 0x1d2330,
        isLight ? 1.52 : 0.86
    )
    root.add(hemiLight)

    const daylightSun = new THREE.DirectionalLight(isLight ? 0xf5f9ff : 0x93c5fd, isLight ? 1.35 : 0.36)
    daylightSun.position.set(-1.6, 1.9, -2.6)
    root.add(daylightSun)

    // Cool crisp ambient daylight/front-bay wash streaming through the front windshield
    const windscreenSunBeam = new THREE.DirectionalLight(isLight ? 0xf2f7ff : 0x93c5fd, isLight ? 1.05 : 0.28)
    windscreenSunBeam.position.set(0.15, 0.55, -6.2)
    root.add(windscreenSunBeam)

    const windscreenFill = new THREE.PointLight(isLight ? 0xf4f8ff : 0xbcd4f8, isLight ? 2.05 : 0.72, 10.2, 1.15)
    windscreenFill.position.set(0.05, 0.48, -5.35)
    root.add(windscreenFill)

    const ceilingFrontWash = new THREE.PointLight(isLight ? 0xf2f7ff : 0xdbeafe, isLight ? 1.38 : 0.62, 7.2, 1.3)
    ceilingFrontWash.position.set(0.0, ceilingY - 0.24, -4.45)
    root.add(ceilingFrontWash)

    // Subtle cool-blue spill from the blue-lit "$10.2" electronic fare box & Octopus reader
    const fareBoxGlowLight = new THREE.PointLight(0x3b82f6, isLight ? 0.36 : 0.68, 1.35, 1.7)
    fareBoxGlowLight.position.set(-0.02, floorY + 1.02, -5.12)
    root.add(fareBoxGlowLight)

    // Soft cyan-blue glow illuminating the steering wheel & driver cockpit dashboard behind the clear acrylic partition
    const cockpitGlowLight = new THREE.PointLight(0x38bdf8, isLight ? 0.34 : 0.64, 1.55, 1.65)
    cockpitGlowLight.position.set(0.76, floorY + 1.04, -5.06)
    root.add(cockpitGlowLight)

    const coveLights = [1.4, -0.8, -2.8, -4.45].map((z) => {
        const pl = new THREE.PointLight(0xf2f7ff, isLight ? 0.64 : 1.12, 5.8, 1.35)
        pl.position.set(0, ceilingY - 0.12, z)
        root.add(pl)
        return pl
    })

    const setTheme = (nextIsLight) => {
        if (nextIsLight === currentIsLight) return
        currentIsLight = nextIsLight
        const nextTextures = getThemeTextures(nextIsLight)
        materials.frontBackdrop.map = nextTextures.frontExt
        materials.frontBackdrop.needsUpdate = true
        materials.leftBackdrop.map = nextTextures.sideExt
        materials.leftBackdrop.needsUpdate = true
        materials.rightBackdrop.map = nextTextures.sideExt
        materials.rightBackdrop.needsUpdate = true
        materials.mirrorReflection.map = nextTextures.mirror
        materials.mirrorReflection.needsUpdate = true

        materials.exitSign.emissiveIntensity = nextIsLight ? 0.34 : 0.72
        materials.epaymentTopSign.emissiveIntensity = nextIsLight ? 0.14 : 0.24
        materials.epaymentFace.emissiveIntensity = nextIsLight ? 0.42 : 0.72
        materials.octopusFace.emissiveIntensity = nextIsLight ? 0.46 : 0.82
        materials.driverDashboardFace.emissiveIntensity = nextIsLight ? 0.78 : 1.25
        materials.cockpitScreenFace.emissiveIntensity = nextIsLight ? 0.65 : 1.05
        materials.driverFareCtrlFace.emissiveIntensity = nextIsLight ? 0.52 : 0.88
        materials.acrylicPartition.color.setHex(nextIsLight ? 0xe0f2fe : 0x7dd3fc)
        materials.acrylicPartition.opacity = nextIsLight ? 0.16 : 0.2
        materials.acrylicEdge.opacity = nextIsLight ? 0.55 : 0.42
        materials.windowGlass.color.setHex(nextIsLight ? 0xc2d5cd : 0x1e293b)
        materials.windowGlass.opacity = nextIsLight ? 0.12 : 0.32
        materials.frostedGlass.color.setHex(nextIsLight ? 0xb4c8cf : 0x6c828c)
        materials.frostedGlass.opacity = nextIsLight ? 0.58 : 0.64
        hemiLight.color.setHex(nextIsLight ? 0xf4f8ff : 0xd8e6fb)
        hemiLight.groundColor.setHex(nextIsLight ? 0x626b78 : 0x1d2330)
        hemiLight.intensity = nextIsLight ? 1.52 : 0.86
        daylightSun.color.setHex(nextIsLight ? 0xf5f9ff : 0x93c5fd)
        daylightSun.intensity = nextIsLight ? 1.35 : 0.36
        windscreenSunBeam.color.setHex(nextIsLight ? 0xf2f7ff : 0x93c5fd)
        windscreenSunBeam.intensity = nextIsLight ? 1.05 : 0.28
        windscreenFill.color.setHex(nextIsLight ? 0xf4f8ff : 0xbcd4f8)
        windscreenFill.intensity = nextIsLight ? 2.05 : 0.72
        ceilingFrontWash.color.setHex(nextIsLight ? 0xf2f7ff : 0xdbeafe)
        ceilingFrontWash.intensity = nextIsLight ? 1.38 : 0.62
        fareBoxGlowLight.intensity = nextIsLight ? 0.36 : 0.68
        cockpitGlowLight.intensity = nextIsLight ? 0.34 : 0.64
        for (const pl of coveLights) {
            pl.intensity = nextIsLight ? 0.64 : 1.12
        }
    }

    const setStopPressed = (pressed) => {
        materials.bellFace.emissive.setHex(pressed ? 0xef4444 : 0x000000)
        materials.bellFace.emissiveIntensity = pressed ? 0.95 : 0
        materials.lowerStopLampFace.color.setHex(pressed ? 0xffffff : 0x4a0d12)
        materials.lowerStopLampFace.emissiveIntensity = pressed ? 1.15 : 0
        materials.lowerStopLampBody.color.setHex(pressed ? 0x991118 : 0x3b0a0e)
        materials.lowerStopLampBody.emissiveIntensity = pressed ? 0.55 : 0
    }

    const dispose = () => {
        for (const item of disposables) {
            item?.dispose?.()
        }
    }

    return {
        group: root,
        materials,
        ceilingY,
        floorY,
        tvScreenCornersWorld,
        setTheme,
        setStopPressed,
        updateLedDisplay,
        dispose,
    }
}
