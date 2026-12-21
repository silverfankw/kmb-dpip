import * as THREE from 'three'
import { CABIN_DIMENSIONS } from './busCompartmentProjection'
import {
    createAirVentGrilleTexture,
    createCabNoticeStripTexture,
    createCeilingHatchTexture,
    createEpaymentReaderTexture,
    createEpaymentTopSignTexture,
    createExitSignTexture,
    createExteriorStreetTexture,
    createLeftGreenSignTexture,
    createLeftRedWarningTexture,
    createLedDotMatrixDisplay,
    createOctopusReaderTexture,
    createRearviewMirrorTexture,
    createSeatbackStickerTexture,
    createStopBellFaceTexture,
    createTransitFloorTexture,
    createVogelSeatCushionTexture,
    createWoodGrainTexture,
} from './busCompartmentTextures'

/**
 * Calibration constants for the authentic upper-left lower-deck 3D TV monitor
 * (mounted above the red wheelchair backrest, matching the Hong Kong KMB ATENU photo).
 */
export const TV_MOUNT_CONFIG = {
    position: { x: -0.68, y: 0.39, z: -3.38 },
    rotationY: 0.42,  // Angled ~24 deg inward toward the center aisle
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
    let mirrorReflectTex = track(createRearviewMirrorTexture(isLight))
    const cabNoticeTex = track(createCabNoticeStripTexture())
    const regularCushionTex = track(createVogelSeatCushionTexture(false))
    const priorityCushionTex = track(createVogelSeatCushionTexture(true))
    const stickerTex = track(createSeatbackStickerTexture())
    const bellFaceTex = track(createStopBellFaceTexture())
    const exitSignTex = track(createExitSignTexture())
    const epaymentTopSignTex = track(createEpaymentTopSignTexture())
    const epaymentTex = track(createEpaymentReaderTexture('10.8'))
    const octopusTex = track(createOctopusReaderTexture('10.8', '5.4'))
    let frontExteriorTex = track(createExteriorStreetTexture(isLight, { variant: 'front' }))
    let leftExteriorTex = track(createExteriorStreetTexture(isLight, { variant: 'side-foliage' }))
    let rightExteriorTex = track(createExteriorStreetTexture(isLight, { variant: 'side-foliage' }))

    // Shared PBR materials tuned to match the ATENU lower-deck photo palette & material sheen
    const materials = {
        ceiling: track(new THREE.MeshStandardMaterial({
            color: 0xeae5da, // Matte off-white molded lower-deck ceiling
            roughness: 0.68,
            metalness: 0.02,
        })),
        ceilingSeam: track(new THREE.MeshStandardMaterial({
            color: 0x3b3935, // Crisp dark seam lines dividing ceiling panels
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
            color: 0xe8e2d4, // Molded cream plastic outer housing framing the front LED sign
            roughness: 0.38,
            metalness: 0.05,
        })),
        ledMatteBlack: track(new THREE.MeshStandardMaterial({
            color: 0x07080b, // Matte-black recessed display housing around the 128×16 dot matrix
            roughness: 0.88,
            metalness: 0.04,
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
        cabClearGlass: track(new THREE.MeshStandardMaterial({
            color: isLight ? 0xeaf4f8 : 0x9ab4c4, // Crisp transparent glass panels separating the front cab
            transparent: true,
            opacity: isLight ? 0.16 : 0.24,
            roughness: 0.06,
            metalness: 0.28,
            side: THREE.DoubleSide,
        })),
        cabGlassSheet: track(new THREE.MeshBasicMaterial({
            color: 0xf8fafc,
            transparent: true,
            opacity: isLight ? 0.38 : 0.2,
            side: THREE.DoubleSide,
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
            emissive: new THREE.Color(0xffffff),
            emissiveMap: epaymentTex,
            emissiveIntensity: isLight ? 0.24 : 0.42,
            roughness: 0.28,
            metalness: 0.08,
            transparent: true,
            alphaTest: 0.05,
        })),
        octopusFace: track(new THREE.MeshStandardMaterial({
            map: octopusTex,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: octopusTex,
            emissiveIntensity: isLight ? 0.24 : 0.42,
            roughness: 0.28,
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
            map: leftExteriorTex,
            side: THREE.DoubleSide,
        })),
        rightBackdrop: track(new THREE.MeshBasicMaterial({
            map: rightExteriorTex,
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

    // Twin recessed circular eyeball AC pods just ahead of the front LED sign
    for (const px of [-0.26, 0.14]) {
        const podGroup = new THREE.Group()
        const podFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.016, 0.095)), materials.darkMetal)
        podGroup.add(podFrame)
        for (const ox of [-0.04, 0.04]) {
            const nozzle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.03, 0.018, 12)), materials.rubberSeal)
            nozzle.position.set(ox, -0.01, 0)
            podGroup.add(nozzle)
        }
        podGroup.position.set(px, getCeilingArchY(px) - 0.008, -5.2)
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

    const addSideWallSegment = (side, zStart, zEnd) => {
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

        const waistRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.068, segLen)), materials.pillarCream)
        waistRail.position.set(side * (halfW - 0.02), windowBottomY, segMid)
        root.add(waistRail)

        const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.068, segLen)), materials.pillarCream)
        topRail.position.set(side * (halfW - 0.02), windowTopY + 0.02, segMid)
        root.add(topRail)
    }

    // Left wall (leaving openings for Front Entrance [-6.65..-5.55] and Middle Exit Door [-0.95..+0.85])
    addSideWallSegment(-1, -5.55, -0.95)
    addSideWallSegment(-1, 0.85, rearZ)
    // Right wall
    addSideWallSegment(1, frontZ + 0.15, rearZ)

    // Cream window pillar & lower fiberglass trim panel beside the TV & wheelchair console (exact photo detail!)
    const leftMainPillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, windowH + 0.1, 0.16)), materials.pillarCream)
    leftMainPillar.position.set(-halfW + 0.05, windowBottomY + windowH * 0.5, -2.92)
    root.add(leftMainPillar)

    const leftWhiteLowerPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.46, 0.68)), materials.pillarCream)
    leftWhiteLowerPanel.position.set(-halfW + 0.05, -0.17, -3.28)
    root.add(leftWhiteLowerPanel)

    // Embossed recessed groove detail on the white lower fiberglass panel beside the wheelchair housing
    const leftWhitePanelGroove = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.095, 0.5)), materials.ceilingSeam)
    leftWhitePanelGroove.position.set(-halfW + 0.088, -0.18, -3.28)
    root.add(leftWhitePanelGroove)

    // Horizontal orange-yellow window guard bar with mounting flanges across the foreground left window
    const leftWindowBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.017, 1.48, 12)), materials.pole)
    leftWindowBar.rotation.x = Math.PI * 0.5
    leftWindowBar.position.set(-halfW + 0.1, -0.02, -2.18)
    root.add(leftWindowBar)

    const leftWindowBarFlange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 12)), materials.pole)
    leftWindowBarFlange.rotation.z = Math.PI * 0.5
    leftWindowBarFlange.position.set(-halfW + 0.075, -0.02, -2.89)
    root.add(leftWindowBarFlange)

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

    // Wall-pillar mounting bracket with twin amber indicator pods on the left pillar (exact photo detail!)
    const pillarMountPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.28, 0.09)), materials.darkMetal)
    pillarMountPlate.position.set(-halfW + 0.11, 0.24, -2.98)
    root.add(pillarMountPlate)
    for (const ly of [0.18, 0.29]) {
        const indicator = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 10, 8)), materials.amberLed)
        indicator.position.set(-halfW + 0.14, ly, -2.96)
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
        createRoundedBezelShape(0.32, 0.68, 0.09, 0.02),
        { depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }
    ))
    const wcLeftCheek = new THREE.Mesh(wcLeftCheekGeo, materials.glossCharcoal)
    wcLeftCheek.position.set(-0.96, floorY + 0.34, -2.84)
    wcGroup.add(wcLeftCheek)

    // Contoured glossy dark-charcoal headrest dome rising cleanly behind the top of the red backrest (exact photo detail!)
    const headrestArchGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.35, 0.36, 0.165, 0.04),
        { depth: 0.085, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3 }
    ))
    const headrestArch = new THREE.Mesh(headrestArchGeo, materials.tvBezelBlack)
    headrestArch.position.set(-0.63, floorY + 0.86, -2.84)
    wcGroup.add(headrestArch)

    // Dark-grey molded plastic backing rim framing the vertical red padded backrest cushion
    const backrestShellGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.365, 0.84, 0.072, 0.052),
        { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }
    ))
    const backrestShell = new THREE.Mesh(backrestShellGeo, materials.glossCharcoal)
    backrestShell.position.set(-0.63, floorY + 0.45, -2.79)
    wcGroup.add(backrestShell)

    // Sleek single-piece rounded-rectangle vertical red padded backrest cushion facing the passenger (+Z)
    const redPadGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.33, 0.8, 0.064, 0.046),
        { depth: 0.055, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 3 }
    ))
    const redBackrest = new THREE.Mesh(redPadGeo, materials.wheelchairRed)
    redBackrest.position.set(-0.63, floorY + 0.45, -2.75)
    wcGroup.add(redBackrest)

    // Horizontal black restraint strap wrapping cleanly across the lower third of the red backrest
    const wcBelt = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.054, 0.022)), materials.rubberSeal)
    wcBelt.position.set(-0.63, floorY + 0.22, -2.675)
    wcGroup.add(wcBelt)

    // Chunky blue seatbelt retractor/buckle housing mounted on the left side of the strap
    const wcBlueHousingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.085, 0.1, 0.014, 0.014),
        { depth: 0.052, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }
    ))
    const wcBlueBuckle = new THREE.Mesh(wcBlueHousingGeo, materials.buckleBlue)
    wcBlueBuckle.position.set(-0.87, floorY + 0.22, -2.72)
    wcGroup.add(wcBlueBuckle)

    // Right-side black buckle receiver with small red release button
    const wcRightLatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, 0.066, 0.036)), materials.darkMetal)
    wcRightLatch.position.set(-0.42, floorY + 0.22, -2.69)
    wcGroup.add(wcRightLatch)
    const wcLatchButton = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.028, 0.01)), materials.wheelchairRed)
    wcLatchButton.position.set(-0.42, floorY + 0.22, -2.67)
    wcGroup.add(wcLatchButton)

    // Orange-yellow curved handrail tubing rising from the wheel-well deck forward into the vertical front stanchion
    const wcRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.44, floorY + 0.72, -3.14),
        new THREE.Vector3(-0.44, floorY + 0.87, -3.16),
        new THREE.Vector3(-0.41, floorY + 0.89, -3.48),
        new THREE.Vector3(-0.37, floorY + 0.91, -4.02),
        new THREE.Vector3(-0.36, floorY + 1.0, -4.18),
    ])
    const wcCurvedRail = new THREE.Mesh(track(new THREE.TubeGeometry(wcRailCurve, 24, 0.017, 10, false)), materials.pole)
    wcGroup.add(wcCurvedRail)

    // Rear-left low arched orange grab handle behind the red backrest (visible behind top-left of cushion in photo)
    const wcRearArchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.88, floorY + 0.72, -3.05),
        new THREE.Vector3(-0.84, floorY + 0.86, -3.14),
        new THREE.Vector3(-0.72, floorY + 0.88, -3.26),
    ])
    const wcRearArch = new THREE.Mesh(track(new THREE.TubeGeometry(wcRearArchCurve, 14, 0.016, 10, false)), materials.pole)
    wcGroup.add(wcRearArch)

    // Vertical orange-yellow front-left stanchion pole rising beside the right edge of the TV monitor to the ceiling
    const frontLeftStanchion = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, ceilingY - floorY, 12)),
        materials.pole
    )
    frontLeftStanchion.position.set(-0.36, (ceilingY + floorY) * 0.5, -4.18)
    wcGroup.add(frontLeftStanchion)

    // Horizontal orange crossbars & curved T-connector joints on the front-left stanchion (matching photo!)
    for (const cy of [floorY + 1.08, floorY + 1.38]) {
        const connector = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.056, 12)), materials.pole)
        connector.position.set(-0.36, cy, -4.18)
        wcGroup.add(connector)

        const crossbar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10)), materials.pole)
        crossbar.rotation.z = Math.PI * 0.5
        crossbar.position.set(-0.53, cy, -4.18)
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

    // Forward molded dark-grey cab door panel (z = -5.38..-4.43) with recessed relief & red driver-notice plaque
    const cabDoorShape = new THREE.Shape()
    cabDoorShape.moveTo(-5.38, floorY)
    cabDoorShape.lineTo(-4.44, floorY)
    cabDoorShape.lineTo(-4.44, floorY + 0.94)
    cabDoorShape.lineTo(-5.38, floorY + 0.98)
    cabDoorShape.closePath()
    rightCorridorGroup.add(extrudeRightCorridorWall(cabDoorShape, 0.052, 0.34, materials.glossCharcoal, 0.006))

    // Subtle recessed vertical door relief inset on the forward cab door
    const cabDoorInset = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.48, 0.42)), materials.darkDash)
    cabDoorInset.position.set(0.335, floorY + 0.46, -4.86)
    rightCorridorGroup.add(cabDoorInset)

    const cabNoticeStrip = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.058)), materials.cabNotice)
    cabNoticeStrip.rotation.y = -Math.PI * 0.5
    cabNoticeStrip.position.set(0.331, floorY + 0.87, -4.84)
    rightCorridorGroup.add(cabNoticeStrip)

    // B. Two crisp transparent glass panels separating the front cab (z = -4.40..-3.59 and z = -3.57..-2.77)
    const glassTopY = ceilingY - 0.21
    const sillYAt = (z) => floorY + 0.64 + ((-2.76 - z) / (-2.76 - -4.40)) * 0.22

    for (const [zFront, zRear] of [[-4.39, -3.59], [-3.565, -2.77]]) {
        const glassShape = new THREE.Shape()
        glassShape.moveTo(zFront, sillYAt(zFront))
        glassShape.lineTo(zRear, sillYAt(zRear))
        glassShape.lineTo(zRear, glassTopY)
        glassShape.lineTo(zFront, glassTopY)
        glassShape.closePath()
        rightCorridorGroup.add(extrudeRightCorridorWall(glassShape, 0.012, wallX + 0.004, materials.cabClearGlass, 0))
    }

    // Slim dark vertical glass-panel seam & forward cab screen frame post
    const midGlassSeam = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.022, glassTopY - sillYAt(-3.58), 0.018)),
        materials.ledMatteBlack
    )
    midGlassSeam.position.set(wallX + 0.01, (glassTopY + sillYAt(-3.58)) * 0.5, -3.578)
    rightCorridorGroup.add(midGlassSeam)

    const frontGlassPost = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.042, glassTopY - (floorY + 0.9), 0.042)),
        materials.ledMatteBlack
    )
    frontGlassPost.position.set(wallX + 0.01, (glassTopY + floorY + 0.9) * 0.5, -4.405)
    rightCorridorGroup.add(frontGlassPost)

    // Black cab-door latch handle, small circular red permit disc & translucent info sheet on the forward cab glass
    const cabLatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.14, 0.056)), materials.ledMatteBlack)
    cabLatch.position.set(wallX + 0.004, 0.02, -4.33)
    rightCorridorGroup.add(cabLatch)

    const redPermitDisc = new THREE.Mesh(track(new THREE.CircleGeometry(0.024, 14)), materials.wheelchairRed)
    redPermitDisc.rotation.y = -Math.PI * 0.5
    redPermitDisc.position.set(wallX + 0.001, -0.14, -4.28)
    rightCorridorGroup.add(redPermitDisc)

    const cabInfoSheet = new THREE.Mesh(track(new THREE.PlaneGeometry(0.34, 0.42)), materials.cabGlassSheet)
    cabInfoSheet.rotation.y = -Math.PI * 0.5
    cabInfoSheet.position.set(wallX + 0.022, 0.16, -3.96)
    rightCorridorGroup.add(cabInfoSheet)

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

    // Steering wheel, dashboard, farebox & dual KMB e-payment + Octopus fare terminal beside orange-brown handrail
    const steeringWheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.19, 0.018, 10, 24)), materials.rubberSeal)
    steeringWheel.rotation.x = 0.95
    steeringWheel.position.set(0.78, floorY + 0.96, -5.65)
    rightCorridorGroup.add(steeringWheel)

    const farebox = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.86, 0.24)), materials.darkMetal)
    farebox.position.set(0.34, floorY + 0.43, -5.42)
    rightCorridorGroup.add(farebox)

    // Orange-brown vertical handrail stanchion positioned cleanly to the right of the dual payment terminal (zero overlap)
    const paymentHandrail = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, 1.24, 12)),
        materials.overheadRailBrown
    )
    paymentHandrail.position.set(0.315, floorY + 0.62, -5.22)
    rightCorridorGroup.add(paymentHandrail)

    // Dual Hong Kong KMB fare payment terminal angled clearly toward the left front entrance (-X)
    const paymentTerminalGroup = new THREE.Group()
    paymentTerminalGroup.position.set(0.12, floorY + 1.05, -5.34)
    paymentTerminalGroup.rotation.set(-0.22, -0.72, 0, 'YXZ')

    // Angled dark brown-charcoal mounting plate strictly behind both readers, bridged to the right handrail via a slim arm
    const mountPlate = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.31, 0.19, 0.018)),
        materials.paymentMountBracket
    )
    mountPlate.position.set(0, -0.02, -0.064)
    paymentTerminalGroup.add(mountPlate)

    const handrailMountArm = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 8)),
        materials.darkMetal
    )
    handrailMountArm.rotation.z = Math.PI * 0.5
    handrailMountArm.position.set(0.19, -0.02, -0.056)
    paymentTerminalGroup.add(handrailMountArm)

    // 1. Left unit: light-grey KMB e-payment reader (QR scanner, red KMB logo, $10.8 screen, contactless tap pad)
    const epayGroup = new THREE.Group()
    epayGroup.position.set(-0.095, -0.016, 0)
    epayGroup.rotation.z = -0.035

    const epayW = 0.156
    const epayH = 0.25
    const epayBodyGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(epayW, epayH, 0.041, 0.041),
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
        track(new THREE.PlaneGeometry(0.148, 0.082)),
        materials.epaymentTopSign
    )
    epayTopSign.position.set(0.004, epayH * 0.5 + 0.036, -0.004)
    epayTopSign.rotation.x = 0.06
    epayGroup.add(epayTopSign)

    paymentTerminalGroup.add(epayGroup)

    // 2. Right unit: dark-bezeled stepped Octopus card reader ($10.8 / $5.4 screen + orange Octopus logo sticker)
    const octoGroup = new THREE.Group()
    octoGroup.position.set(0.082, 0.006, 0.002)
    octoGroup.rotation.z = -0.025

    const octoW = 0.188
    const octoH = 0.22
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

    // Metallic cylindrical mounting stem protruding beneath the Octopus reader (matching photo!)
    const octoStem = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.014, 0.014, 0.042, 12)),
        materials.silverRail
    )
    octoStem.position.set(-0.015, -octoH * 0.5 - 0.016, -0.024)
    octoGroup.add(octoStem)

    paymentTerminalGroup.add(octoGroup)
    rightCorridorGroup.add(paymentTerminalGroup)

    // Front vestibule horizontal orange safety rail positioned cleanly on the left side well clear of the payment machines
    const frontGuardRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 10)), materials.pole)
    frontGuardRail.rotation.z = Math.PI * 0.5
    frontGuardRail.position.set(-0.32, floorY + 0.88, -5.62)
    rightCorridorGroup.add(frontGuardRail)

    root.add(rightCorridorGroup)

    // 11. FRONT OVERHEAD CREAM-FRAMED 128×16 AMBER-ORANGE LED DOT-MATRIX DISPLAY, CCTV, LEFT SIGNS & MIRROR
    const ledPodGroup = new THREE.Group()
    ledPodGroup.position.set(-0.04, ceilingY - 0.34, -5.45)

    // Wide rounded-corner cream plastic outer frame
    const ledCreamGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.74, 0.19, 0.024, 0.072),
        { depth: 0.08, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }
    ))
    const ledCreamMesh = new THREE.Mesh(ledCreamGeo, materials.ledCreamFrame)
    ledCreamMesh.position.set(0, 0, -0.075)
    ledPodGroup.add(ledCreamMesh)

    // Recessed matte-black rounded-corner LED display housing inside the cream frame
    const ledBlackGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.68, 0.14, 0.018, 0.052),
        { depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }
    ))
    const ledBlackMesh = new THREE.Mesh(ledBlackGeo, materials.ledMatteBlack)
    ledBlackMesh.position.set(0, 0.002, -0.005)
    ledPodGroup.add(ledBlackMesh)

    // Exact 8:1 aspect ratio (128 × 16 square-pitch round diodes) active dot-matrix LED plane
    const ledSignFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.624, 0.078)), materials.welcomeLed)
    ledSignFace.position.set(0, 0.004, 0.018)
    ledPodGroup.add(ledSignFace)

    // Tiny mounting screws on top-left & top-right of the matte-black LED housing
    for (const sx of [-0.315, 0.315]) {
        const screw = new THREE.Mesh(track(new THREE.CircleGeometry(0.005, 8)), materials.silverRail)
        screw.position.set(sx, 0.052, 0.018)
        ledPodGroup.add(screw)
    }

    root.add(ledPodGroup)

    // Small circular black dome security camera mounted immediately to the left of the LED sign (matching photo!)
    const cctvGroup = new THREE.Group()
    const cctvBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.04, 0.036, 18)), materials.darkDash)
    cctvBase.rotation.x = Math.PI * 0.5
    cctvGroup.add(cctvBase)
    const cctvLensRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.022, 0.005, 8, 18)), materials.silverRail)
    cctvLensRim.position.set(0, 0, 0.019)
    cctvGroup.add(cctvLensRim)
    const cctvLens = new THREE.Mesh(track(new THREE.SphereGeometry(0.02, 14, 10)), materials.tvBezelBlack)
    cctvLens.position.set(0, 0, 0.014)
    cctvGroup.add(cctvLens)
    cctvGroup.position.set(-0.445, ceilingY - 0.32, -5.42)
    root.add(cctvGroup)

    // Small red warning label & green sign visible on the far-left edge near the windshield (matching photo!)
    const leftRedWarning = new THREE.Mesh(track(new THREE.PlaneGeometry(0.11, 0.036)), materials.leftRedWarning)
    leftRedWarning.position.set(-0.54, ceilingY - 0.39, -5.44)
    root.add(leftRedWarning)

    const leftGreenSignBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.105, 0.088, 0.02)), materials.darkMetal)
    leftGreenSignBox.position.set(-0.54, ceilingY - 0.46, -5.45)
    root.add(leftGreenSignBox)

    const leftGreenSign = new THREE.Mesh(track(new THREE.PlaneGeometry(0.098, 0.08)), materials.leftGreenSign)
    leftGreenSign.position.set(-0.54, ceilingY - 0.46, -5.438)
    root.add(leftGreenSign)

    // Rounded-rectangle black rearview mirror hanging below the right side of the LED sign, reflecting the interior
    const mirrorGroup = new THREE.Group()
    mirrorGroup.position.set(0.16, ceilingY - 0.54, -5.38)
    mirrorGroup.rotation.y = -0.22

    const mirrorStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8)), materials.darkMetal)
    mirrorStem.position.set(0, 0.11, -0.01)
    mirrorGroup.add(mirrorStem)

    const mirrorHousingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedBezelShape(0.145, 0.185, 0.022, 0.022),
        { depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }
    ))
    const mirrorHousing = new THREE.Mesh(mirrorHousingGeo, materials.tvBezelBlack)
    mirrorHousing.position.set(0, 0, -0.022)
    mirrorGroup.add(mirrorHousing)

    const mirrorGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.122, 0.162)), materials.mirrorReflection)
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
    const addDoubleGlassDoor = ({ zStart, zEnd, showExitSign = false }) => {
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

            const doorHandle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 10)), materials.pole)
            doorHandle.position.set(-halfW + 0.075, floorY + 1.06, doorMid + offset * 0.45)
            doorGroup.add(doorHandle)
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

    addDoubleGlassDoor({ zStart: -6.65, zEnd: -5.55, showExitSign: false })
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

    // 14. Natural Day / Night Cabin Lighting Rig (balanced daylight from front windscreen & left window!)
    const hemiLight = new THREE.HemisphereLight(
        isLight ? 0xf8fbff : 0xcbd9f5,
        isLight ? 0x7b6a58 : 0x26221e,
        isLight ? 1.55 : 0.78
    )
    root.add(hemiLight)

    const daylightSun = new THREE.DirectionalLight(isLight ? 0xfffaf2 : 0x93c5fd, isLight ? 1.45 : 0.35)
    daylightSun.position.set(-1.8, 1.9, -2.5)
    root.add(daylightSun)

    // Strong natural daylight spill streaming through the front windshield & illuminating the corridor handrails & ceiling
    const windscreenSunBeam = new THREE.DirectionalLight(isLight ? 0xfffdf6 : 0x93c5fd, isLight ? 1.15 : 0.28)
    windscreenSunBeam.position.set(0.15, 0.55, -6.2)
    root.add(windscreenSunBeam)

    const windscreenFill = new THREE.PointLight(isLight ? 0xffffff : 0x93c5fd, isLight ? 2.25 : 0.65, 10.2, 1.15)
    windscreenFill.position.set(0.05, 0.45, -5.55)
    root.add(windscreenFill)

    const ceilingFrontWash = new THREE.PointLight(isLight ? 0xfffdf8 : 0xbcd4f8, isLight ? 1.45 : 0.42, 7.2, 1.3)
    ceilingFrontWash.position.set(-0.04, ceilingY - 0.28, -4.65)
    root.add(ceilingFrontWash)

    const coveLights = [1.4, -0.8, -2.8, -4.6].map((z) => {
        const pl = new THREE.PointLight(0xf6f9ff, isLight ? 0.58 : 1.05, 5.8, 1.35)
        pl.position.set(0, ceilingY - 0.12, z)
        root.add(pl)
        return pl
    })

    const setTheme = (nextIsLight) => {
        const nextFrontExt = createExteriorStreetTexture(nextIsLight, { variant: 'front' })
        const nextLeftExt = createExteriorStreetTexture(nextIsLight, { variant: 'side-foliage' })
        const nextRightExt = createExteriorStreetTexture(nextIsLight, { variant: 'side-foliage' })
        const nextMirrorTex = createRearviewMirrorTexture(nextIsLight)
        materials.frontBackdrop.map = nextFrontExt
        materials.frontBackdrop.needsUpdate = true
        materials.leftBackdrop.map = nextLeftExt
        materials.leftBackdrop.needsUpdate = true
        materials.rightBackdrop.map = nextRightExt
        materials.rightBackdrop.needsUpdate = true
        materials.mirrorReflection.map = nextMirrorTex
        materials.mirrorReflection.needsUpdate = true
        frontExteriorTex.dispose()
        leftExteriorTex.dispose()
        rightExteriorTex.dispose()
        mirrorReflectTex.dispose()
        frontExteriorTex = nextFrontExt
        leftExteriorTex = nextLeftExt
        rightExteriorTex = nextRightExt
        mirrorReflectTex = nextMirrorTex

        materials.exitSign.emissiveIntensity = nextIsLight ? 0.34 : 0.72
        materials.epaymentTopSign.emissiveIntensity = nextIsLight ? 0.14 : 0.24
        materials.epaymentFace.emissiveIntensity = nextIsLight ? 0.24 : 0.42
        materials.octopusFace.emissiveIntensity = nextIsLight ? 0.24 : 0.42
        materials.windowGlass.color.setHex(nextIsLight ? 0xc2d5cd : 0x1e293b)
        materials.windowGlass.opacity = nextIsLight ? 0.12 : 0.32
        materials.frostedGlass.color.setHex(nextIsLight ? 0xb4c8cf : 0x6c828c)
        materials.frostedGlass.opacity = nextIsLight ? 0.58 : 0.64
        materials.cabClearGlass.color.setHex(nextIsLight ? 0xeaf4f8 : 0x9ab4c4)
        materials.cabClearGlass.opacity = nextIsLight ? 0.16 : 0.24
        materials.cabGlassSheet.opacity = nextIsLight ? 0.38 : 0.2
        hemiLight.color.setHex(nextIsLight ? 0xf8fbff : 0xcbd9f5)
        hemiLight.groundColor.setHex(nextIsLight ? 0x7b6a58 : 0x26221e)
        hemiLight.intensity = nextIsLight ? 1.55 : 0.78
        daylightSun.color.setHex(nextIsLight ? 0xfffaf2 : 0x93c5fd)
        daylightSun.intensity = nextIsLight ? 1.45 : 0.35
        windscreenSunBeam.color.setHex(nextIsLight ? 0xfffdf6 : 0x93c5fd)
        windscreenSunBeam.intensity = nextIsLight ? 1.15 : 0.28
        windscreenFill.color.setHex(nextIsLight ? 0xffffff : 0x93c5fd)
        windscreenFill.intensity = nextIsLight ? 2.25 : 0.65
        ceilingFrontWash.color.setHex(nextIsLight ? 0xfffdf8 : 0xbcd4f8)
        ceilingFrontWash.intensity = nextIsLight ? 1.45 : 0.42
        for (const pl of coveLights) {
            pl.intensity = nextIsLight ? 0.58 : 1.05
        }
    }

    const setStopPressed = (pressed) => {
        materials.bellFace.emissive.setHex(pressed ? 0xef4444 : 0x000000)
        materials.bellFace.emissiveIntensity = pressed ? 0.75 : 0
    }

    const dispose = () => {
        frontExteriorTex?.dispose()
        leftExteriorTex?.dispose()
        rightExteriorTex?.dispose()
        mirrorReflectTex?.dispose()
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
