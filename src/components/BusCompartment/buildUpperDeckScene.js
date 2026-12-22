import * as THREE from 'three'
import { CABIN_DIMENSIONS } from './busCompartmentProjection'
import {
    createExteriorStreetTexture,
    createFleetStickerTexture,
    createLedDotMatrixDisplay,
    createRedIndicatorLampTexture,
    createStopBellFaceTexture,
    createTransitFloorTexture,
    createUpperDeckFrontExteriorTexture,
    createUpperDeckSeatStickerTexture,
    createUpperPodGlossSheenTexture,
    createVandalismPlaqueTexture,
    createVogelSeatCushionTexture,
    createWoodGrainTexture,
} from './busCompartmentTextures'

/**
 * Calibration constants for the Upper Deck (VK 7596 / ATENU) right-hand
 * staircase-balustrade 3D AuxiliaryDisplayPanel monitor (800 x 480),
 * mounted on the rear stairwell stanchion (one handrail further back).
 */
export const UPPER_AUX_TV_CONFIG = {
    position: { x: 0.78, y: 0.4, z: -0.82 },
    rotationY: -0.05, // Nearly square to the aisle viewer, slight inward angle matching photo
    rotationX: 0.02,
    bezelWidth: 0.7,
    bezelHeight: 0.44,
    screenWidth: 0.62,  // Exact 5:3 active LCD aperture matching 800 x 480 AuxiliaryDisplayPanel
    screenHeight: 0.372,
    virtualWidth: 800,
    virtualHeight: 480,
}

// Authentic KMB Upper Deck mustard-yellow pole color ("黃柱", VK 7596 / ATENU1403)
export const UPPER_DECK_POLE_COLOR = 0xe3b33a

/**
 * Spatial calibration for the right-side upper-deck staircase well with the open
 * entrance at the most front (^ / -Z) and steps descending rearward (v / +Z).
 */
export const UPPER_STAIR_LAYOUT = {
    aisleX: 0.37,
    wellLeftX: 0.39,
    rearZ: -0.9,           // Rear bulkhead & rear-most handrail (curved behind monitor)
    entranceRearZ: -2.46,  // Front jamb of enclosed balustrade & top step drop-off
    frontZ: -3.4,          // Most-front corner of the open stair entrance landing
    stanchionZs: [-0.9, -2.46],
}

/**
 * Creates the iconic KMB Enviro500 MMC curved double-wing / almond-arch upper-deck
 * overhead stop display housing profile (matching the VR 6284 reference photo).
 */
const createUpperLedPodShape = (w, h) => {
    const hw = w * 0.5
    const hh = h * 0.5
    const shape = new THREE.Shape()
    shape.moveTo(0, hh)
    shape.lineTo(hw * 0.44, hh * 0.98)
    shape.bezierCurveTo(hw * 0.72, hh * 0.92, hw * 0.82, hh * 0.4, hw * 0.99, hh * 0.12)
    shape.quadraticCurveTo(hw * 1.02, -hh * 0.08, hw * 0.93, -hh * 0.44)
    shape.bezierCurveTo(hw * 0.68, -hh * 0.88, hw * 0.32, -hh, 0, -hh)
    shape.bezierCurveTo(-hw * 0.32, -hh, -hw * 0.68, -hh * 0.88, -hw * 0.93, -hh * 0.44)
    shape.quadraticCurveTo(-hw * 1.02, -hh * 0.08, -hw * 0.99, hh * 0.12)
    shape.bezierCurveTo(-hw * 0.82, hh * 0.4, -hw * 0.72, hh * 0.92, -hw * 0.44, hh * 0.98)
    shape.closePath()
    return shape
}

const createRoundedRectShape = (w, h, r) => {
    const hw = w * 0.5
    const hh = h * 0.5
    const cr = Math.min(r, hw, hh)
    const shape = new THREE.Shape()
    shape.moveTo(-hw + cr, hh)
    shape.lineTo(hw - cr, hh)
    shape.quadraticCurveTo(hw, hh, hw, hh - cr)
    shape.lineTo(hw, -hh + cr)
    shape.quadraticCurveTo(hw, -hh, hw - cr, -hh)
    shape.lineTo(-hw + cr, -hh)
    shape.quadraticCurveTo(-hw, -hh, -hw, -hh + cr)
    shape.lineTo(-hw, hh - cr)
    shape.quadraticCurveTo(-hw, hh, -hw + cr, hh)
    return shape
}

const createUpperDeckSeat = ({ materials, showSticker = true }) => {
    const group = new THREE.Group()

    // Seat base cushion & dark under-seat pedestal
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.085, 0.42), materials.regularCushion)
    baseMesh.position.set(0, -0.58, 0.04)
    group.add(baseMesh)

    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 0.06), materials.darkMetal)
    legMesh.position.set(0, -0.8, -0.02)
    group.add(legMesh)

    // Sculpted charcoal-black Vogelsitze Revo S backrest assembly (exact photo silhouette!)
    const backGroup = new THREE.Group()
    backGroup.position.set(0, -0.55, -0.14)
    backGroup.rotation.x = 0.1

    const cushionFront = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.58, 0.05), materials.regularCushion)
    cushionFront.position.set(0, 0.3, -0.026)
    backGroup.add(cushionFront)

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.058), materials.seatShell)
    headrest.position.set(0, 0.67, 0.002)
    backGroup.add(headrest)

    // Moulded charcoal-black rear plastic shell with subtle bevel
    const rearShell = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.68, 0.04), materials.seatShell)
    rearShell.position.set(0, 0.34, 0.02)
    backGroup.add(rearShell)

    // Signature black open trapezoidal corner grab handles on upper seatback corners
    for (const side of [-1, 1]) {
        const handleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), materials.seatHandle)
        handleTop.rotation.z = Math.PI * 0.5
        handleTop.position.set(side * 0.145, 0.77, 0.01)
        backGroup.add(handleTop)

        const handleSide = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.17, 8), materials.seatHandle)
        handleSide.rotation.z = side * 0.22
        handleSide.position.set(side * 0.19, 0.695, 0.01)
        backGroup.add(handleSide)
    }

    // White/grey KMB passenger information sticker on lower-mid rear shell (matching photo!)
    if (showSticker) {
        const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.125), materials.seatSticker)
        sticker.position.set(0, 0.44, 0.043)
        backGroup.add(sticker)
    }

    group.add(backGroup)

    // Small black seatbelt guide loop & red buckle accent on aisle side
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.048, 0.032), materials.redPlastic)
    buckle.position.set(0.205, -0.52, -0.08)
    group.add(buckle)

    return group
}

/**
 * Builds a photo-faithful Three.js 3D interior of the Hong Kong KMB Red Bus
 * Dennis Enviro500 MMC (ATENU / VK 7596) Upper Deck, featuring the twin continuous
 * glowing white LED ceiling diffusers, burgundy AC coves, front VK 7596 wide bulkhead
 * pod, left Vogelsitze seat rows, and right-side yellow staircase balustrade with the
 * integrated 3D AuxiliaryDisplayPanel monitor.
 */
export const buildUpperDeckScene = ({ isLight = false }) => {
    const root = new THREE.Group()
    const disposables = []
    const track = (obj) => {
        if (obj) disposables.push(obj)
        return obj
    }

    const ceilingY = CABIN_DIMENSIONS.upperCeilingY
    const floorY = CABIN_DIMENSIONS.upperFloorY
    const halfW = CABIN_DIMENSIONS.halfWidth
    const frontZ = CABIN_DIMENSIONS.upperFrontBulkheadZ
    const rearZ = CABIN_DIMENSIONS.upperRearZ
    const cabinLen = rearZ - frontZ
    const midZ = (rearZ + frontZ) * 0.5

    // Procedural textures
    const woodTex = track(createWoodGrainTexture())
    const floorTex = track(createTransitFloorTexture())
    const regularCushionTex = track(createVogelSeatCushionTexture(false))
    const stickerTex = track(createUpperDeckSeatStickerTexture())
    const fleetStickerTex = track(createFleetStickerTexture('VC 3277', { roundedPlate: true }))
    const redLampTex = track(createRedIndicatorLampTexture())
    const podGlossSheenTex = track(createUpperPodGlossSheenTexture())
    const { texture: welcomeLedTex, update: updateLedDisplay } = createLedDotMatrixDisplay()
    track(welcomeLedTex)
    const plaqueTex = track(createVandalismPlaqueTexture())
    const bellFaceTex = track(createStopBellFaceTexture())
    const themeTextureCache = { light: null, dark: null }
    const getThemeTextures = (lightMode) => {
        const key = lightMode ? 'light' : 'dark'
        if (!themeTextureCache[key]) {
            themeTextureCache[key] = {
                frontExt: track(createUpperDeckFrontExteriorTexture(lightMode)),
                sideExt: track(createExteriorStreetTexture(lightMode, { variant: 'side-foliage' })),
            }
        }
        return themeTextureCache[key]
    }
    let currentIsLight = isLight
    const initialThemeTextures = getThemeTextures(isLight)
    const frontExteriorTex = initialThemeTextures.frontExt
    const sideExteriorTex = initialThemeTextures.sideExt

    const materials = {
        ceiling: track(new THREE.MeshStandardMaterial({
            color: 0xe4e0d6,
            roughness: 0.28, // Glossy reflection down the upper-deck ceiling arch as in photo
            metalness: 0.08,
        })),
        ceilingSeam: track(new THREE.MeshStandardMaterial({
            color: 0xb8b2a6,
            roughness: 0.55,
        })),
        redCove: track(new THREE.MeshStandardMaterial({
            color: 0x9f343e, // Authentic KMB City-Red / burgundy upper-deck AC cove
            roughness: 0.42,
            metalness: 0.06,
        })),
        ledTube: track(new THREE.MeshStandardMaterial({
            color: 0xf8fbff,
            emissive: new THREE.Color(0xf0f7ff),
            emissiveIntensity: isLight ? 0.92 : 1.48,
            roughness: 0.16,
        })),
        silverTrim: track(new THREE.MeshStandardMaterial({
            color: 0xd0d7e0,
            roughness: 0.24,
            metalness: 0.78,
        })),
        pillarCream: track(new THREE.MeshStandardMaterial({
            color: 0xe3dfd5,
            roughness: 0.46,
            metalness: 0.04,
        })),
        woodWall: track(new THREE.MeshStandardMaterial({
            map: woodTex,
            roughness: 0.54,
            metalness: 0.04,
        })),
        floor: track(new THREE.MeshStandardMaterial({
            map: floorTex,
            roughness: 0.74,
            metalness: 0.05,
        })),
        darkDash: track(new THREE.MeshStandardMaterial({
            color: 0x202329,
            roughness: 0.46,
            metalness: 0.12,
        })),
        darkMetal: track(new THREE.MeshStandardMaterial({
            color: 0x15181e,
            roughness: 0.36,
            metalness: 0.48,
        })),
        tvBezelBlack: track(new THREE.MeshStandardMaterial({
            color: 0x0c0e13,
            roughness: 0.24,
            metalness: 0.24,
        })),
        tvScreenBack: track(new THREE.MeshStandardMaterial({
            color: 0x05070a,
            roughness: 0.16,
            metalness: 0.16,
        })),
        pole: track(new THREE.MeshStandardMaterial({
            color: UPPER_DECK_POLE_COLOR,
            roughness: 0.3,
            metalness: 0.16,
        })),
        regularCushion: track(new THREE.MeshStandardMaterial({
            map: regularCushionTex,
            roughness: 0.62,
            metalness: 0.03,
        })),
        seatShell: track(new THREE.MeshStandardMaterial({
            color: 0x25282f, // Deep charcoal molded Vogelsitze Revo S rear shell
            roughness: 0.38,
            metalness: 0.1,
        })),
        seatHandle: track(new THREE.MeshStandardMaterial({
            color: 0x15171b,
            roughness: 0.36,
            metalness: 0.2,
        })),
        seatSticker: track(new THREE.MeshBasicMaterial({ map: stickerTex })),
        fleetPlateBody: track(new THREE.MeshStandardMaterial({
            color: 0xeeeff1,
            roughness: 1,
            metalness: 0,
        })),
        fleetSticker: track(new THREE.MeshStandardMaterial({
            map: fleetStickerTex,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: fleetStickerTex,
            emissiveIntensity: 0.38,
            roughness: 1,
            metalness: 0,
            transparent: true,
            alphaTest: 0.05,
        })),
        podBeigeTrim: track(new THREE.MeshStandardMaterial({
            color: 0xe3dfd2, // Molded glossy beige plastic outer border trim
            roughness: 0.22,
            metalness: 0.08,
        })),
        podGlossBlack: track(new THREE.MeshStandardMaterial({
            color: 0x090b0f, // Smooth satin dark-acrylic housing matching the LED display surface
            roughness: 0.36,
            metalness: 0.12,
        })),
        podGlossSheen: track(new THREE.MeshBasicMaterial({
            map: podGlossSheenTex,
            transparent: true,
            opacity: isLight ? 0.24 : 0.14,
            depthWrite: false,
        })),
        ledMatteBlack: track(new THREE.MeshStandardMaterial({
            color: 0x080a0e,
            roughness: 0.48,
            metalness: 0.06,
        })),
        frontLedFace: track(new THREE.MeshBasicMaterial({
            map: welcomeLedTex,
            toneMapped: false,
            fog: false,
        })),
        vandalismPlaque: track(new THREE.MeshBasicMaterial({ map: plaqueTex })),
        bellFace: track(new THREE.MeshStandardMaterial({
            map: bellFaceTex,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0,
            roughness: 0.35,
        })),
        stopLamp: track(new THREE.MeshStandardMaterial({
            map: redLampTex,
            color: 0x4a0d12,
            emissive: new THREE.Color(0xff2a22),
            emissiveMap: redLampTex,
            emissiveIntensity: 0,
            roughness: 0.14,
            metalness: 0.1,
            transparent: true,
            alphaTest: 0.05,
        })),
        stopLampBody: track(new THREE.MeshStandardMaterial({
            color: 0x3b0a0e,
            emissive: new THREE.Color(0xb91c1c),
            emissiveIntensity: 0,
            roughness: 0.18,
            metalness: 0.14,
        })),
        stopLampTrimGlow: track(new THREE.MeshBasicMaterial({
            color: 0xff3b30,
            transparent: true,
            opacity: 0,
            depthWrite: false,
        })),
        makerBadge: track(new THREE.MeshBasicMaterial({
            color: 0xcbd5e1,
            transparent: true,
            opacity: 0.58,
        })),
        redPlastic: track(new THREE.MeshStandardMaterial({
            color: 0xc81e26,
            roughness: 0.36,
        })),
        yellowNosing: track(new THREE.MeshStandardMaterial({
            color: 0xeab308,
            roughness: 0.5,
        })),
        windowGlass: track(new THREE.MeshStandardMaterial({
            color: isLight ? 0xdbeafe : 0x1e293b,
            transparent: true,
            opacity: isLight ? 0.12 : 0.3,
            roughness: 0.1,
            metalness: 0.22,
        })),
        frontBackdrop: track(new THREE.MeshBasicMaterial({
            map: frontExteriorTex,
            side: THREE.DoubleSide,
        })),
        sideBackdrop: track(new THREE.MeshBasicMaterial({
            map: sideExteriorTex,
            side: THREE.DoubleSide,
        })),
    }

    // 1. Exterior Hong Kong terminus & passing KMB red bus outside front & side windows
    const frontBackdrop = new THREE.Mesh(track(new THREE.PlaneGeometry(6.4, 3.6)), materials.frontBackdrop)
    frontBackdrop.position.set(0, 0.04, frontZ - 1.35)
    root.add(frontBackdrop)

    for (const side of [-1, 1]) {
        const sideBackdrop = new THREE.Mesh(track(new THREE.PlaneGeometry(cabinLen + 3.0, 3.4)), materials.sideBackdrop)
        sideBackdrop.position.set(side * (halfW + 0.95), 0.06, midZ)
        sideBackdrop.rotation.y = -side * Math.PI * 0.5
        root.add(sideBackdrop)
    }

    // 2. Non-slip mineral-speckled upper-deck floor with cutout opening for the descending stairwell
    const floorShape = new THREE.Shape()
    floorShape.moveTo(-halfW, -rearZ)
    floorShape.lineTo(halfW, -rearZ)
    floorShape.lineTo(halfW, -frontZ)
    floorShape.lineTo(-halfW, -frontZ)
    floorShape.closePath()

    // Cutout strictly inside outer contour for clean triangulation; front landing [-3.40..-2.46] stays flush with aisle
    const stairHole = new THREE.Path()
    stairHole.moveTo(UPPER_STAIR_LAYOUT.wellLeftX, -UPPER_STAIR_LAYOUT.rearZ)
    stairHole.lineTo(UPPER_STAIR_LAYOUT.wellLeftX, -UPPER_STAIR_LAYOUT.entranceRearZ)
    stairHole.lineTo(halfW - 0.01, -UPPER_STAIR_LAYOUT.entranceRearZ)
    stairHole.lineTo(halfW - 0.01, -UPPER_STAIR_LAYOUT.rearZ)
    stairHole.closePath()
    floorShape.holes.push(stairHole)

    const floorGeo = track(new THREE.ShapeGeometry(floorShape))
    const floorPosAttr = floorGeo.attributes.position
    const floorUvAttr = floorGeo.attributes.uv
    for (let i = 0; i < floorPosAttr.count; i++) {
        const u = (floorPosAttr.getX(i) + halfW) / (halfW * 2)
        const v = (floorPosAttr.getY(i) + rearZ) / cabinLen
        floorUvAttr.setXY(i, u, v)
    }
    floorUvAttr.needsUpdate = true

    const floor = new THREE.Mesh(floorGeo, materials.floor)
    floor.rotation.x = -Math.PI * 0.5
    floor.position.set(0, floorY, 0)
    root.add(floor)

    // 3. Smooth glossy warm-cream center ceiling arch & transverse seams
    const ceilingWidth = 1.44
    const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(ceilingWidth, cabinLen)), materials.ceiling)
    ceiling.rotation.x = Math.PI * 0.5
    ceiling.position.set(0, ceilingY, midZ)
    root.add(ceiling)

    const seamGeo = track(new THREE.BoxGeometry(ceilingWidth, 0.005, 0.014))
    for (let z = rearZ - 0.5; z > frontZ + 0.6; z -= 1.15) {
        const seam = new THREE.Mesh(seamGeo, materials.ceilingSeam)
        seam.position.set(0, ceilingY - 0.003, z)
        root.add(seam)
    }

    // 4. Twin continuous curved glowing frosted-white LED cove light diffusers + burgundy AC side coves
    const ledGeo = track(new THREE.CylinderGeometry(0.056, 0.056, cabinLen, 16))
    const trimGeo = track(new THREE.BoxGeometry(0.022, 0.022, cabinLen))
    const coveGeo = track(new THREE.BoxGeometry(0.58, 0.026, cabinLen))
    const ventPodGeo = track(new THREE.CylinderGeometry(0.046, 0.05, 0.022, 14))
    const slotVentGeo = track(new THREE.BoxGeometry(0.088, 0.02, 0.26))

    for (const side of [-1, 1]) {
        const ledTube = new THREE.Mesh(ledGeo, materials.ledTube)
        ledTube.rotation.x = Math.PI * 0.5
        ledTube.position.set(side * 0.74, ceilingY - 0.032, midZ)
        root.add(ledTube)

        const trim = new THREE.Mesh(trimGeo, materials.silverTrim)
        trim.position.set(side * 0.68, ceilingY - 0.014, midZ)
        root.add(trim)

        const cove = new THREE.Mesh(coveGeo, materials.redCove)
        cove.rotation.z = -side * 0.5
        cove.position.set(side * 0.99, ceilingY - 0.16, midZ)
        root.add(cove)

        for (let z = rearZ - 0.4; z > frontZ + 0.55; z -= 0.92) {
            const nozzle = new THREE.Mesh(ventPodGeo, materials.darkMetal)
            nozzle.rotation.z = -side * 0.5
            nozzle.position.set(side * 1.02, ceilingY - 0.19, z)
            root.add(nozzle)

            const slot = new THREE.Mesh(slotVentGeo, materials.darkMetal)
            slot.rotation.z = -side * 0.5
            slot.position.set(side * 0.9, ceilingY - 0.132, z - 0.44)
            root.add(slot)
        }
    }

    // 5. Side walls, panoramic tinted upper-deck windows, cream pillars & red break-glass hammers
    const windowTopY = ceilingY - 0.3
    const windowBottomY = -0.34
    const windowH = windowTopY - windowBottomY
    const lowerWallH = windowBottomY - floorY
    const pillarGeo = track(new THREE.BoxGeometry(0.06, windowH + 0.06, 0.13))
    const hammerGeo = track(new THREE.BoxGeometry(0.038, 0.145, 0.048))

    for (const side of [-1, 1]) {
        const lowerWall = new THREE.Mesh(track(new THREE.PlaneGeometry(cabinLen, lowerWallH)), materials.woodWall)
        lowerWall.rotation.y = -side * Math.PI * 0.5
        lowerWall.position.set(side * halfW, floorY + lowerWallH * 0.5, midZ)
        root.add(lowerWall)

        const sideGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(cabinLen, windowH)), materials.windowGlass)
        sideGlass.rotation.y = -side * Math.PI * 0.5
        sideGlass.position.set(side * (halfW + 0.01), windowBottomY + windowH * 0.5, midZ)
        root.add(sideGlass)

        const waistRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.065, cabinLen)), materials.darkDash)
        waistRail.position.set(side * (halfW - 0.015), windowBottomY, midZ)
        root.add(waistRail)

        const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.068, cabinLen)), materials.pillarCream)
        topRail.position.set(side * (halfW - 0.015), windowTopY + 0.02, midZ)
        root.add(topRail)

        let pIdx = 0
        for (let z = rearZ - 0.6; z >= frontZ + 0.4; z -= 1.24) {
            const pillar = new THREE.Mesh(pillarGeo, materials.pillarCream)
            pillar.rotation.x = -0.06
            pillar.position.set(side * (halfW - 0.02), windowBottomY + windowH * 0.5, z)
            root.add(pillar)

            // Red emergency break-glass hammer on left window pillars (clearly visible in photo!)
            if (side === -1 && pIdx % 2 === 1) {
                const hammer = new THREE.Mesh(hammerGeo, materials.redPlastic)
                hammer.position.set(side * (halfW - 0.058), windowBottomY + windowH * 0.66, z + 0.01)
                root.add(hammer)
            }
            pIdx++
        }
    }

    // 6. Front panoramic windscreen, dark lower dash, vandalism plaque & yellow windscreen safety rail
    const frontDashH = 0.72
    const frontDash = new THREE.Mesh(track(new THREE.BoxGeometry(halfW * 2, frontDashH, 0.14)), materials.darkDash)
    frontDash.position.set(0, floorY + frontDashH * 0.5, frontZ)
    root.add(frontDash)

    const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.088)), materials.vandalismPlaque)
    plaque.position.set(0, floorY + 0.54, frontZ + 0.075)
    root.add(plaque)

    const frontGlassH = windowTopY - (floorY + frontDashH) + 0.04
    const frontGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(halfW * 1.88, frontGlassH)), materials.windowGlass)
    frontGlass.position.set(0, floorY + frontDashH + frontGlassH * 0.5, frontZ + 0.02)
    root.add(frontGlass)

    const frontHeader = new THREE.Mesh(track(new THREE.BoxGeometry(halfW * 2, 0.28, 0.26)), materials.pillarCream)
    frontHeader.position.set(0, ceilingY - 0.14, frontZ + 0.1)
    root.add(frontHeader)

    for (const side of [-1, 1]) {
        const aPillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, ceilingY - floorY, 0.18)), materials.pillarCream)
        aPillar.position.set(side * (halfW - 0.06), (ceilingY + floorY) * 0.5, frontZ + 0.06)
        root.add(aPillar)
    }

    // Yellow horizontal windscreen safety bar & center vertical stanchion (exact photo detail!)
    const frontRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.017, 2.08, 12)), materials.pole)
    frontRail.rotation.z = Math.PI * 0.5
    frontRail.position.set(0, -0.08, frontZ + 0.15)
    root.add(frontRail)

    const frontStanchion = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.017, 0.32, 12)), materials.pole)
    frontStanchion.position.set(0, -0.24, frontZ + 0.15)
    root.add(frontStanchion)

    // 7. FRONT CENTER OVERHEAD CURVED GLOSSY-BLACK & BEIGE 報站 DISPLAY SHELL (VR 6284 + 128×16 LED + RED INDICATOR)
    const frontPodGroup = new THREE.Group()
    frontPodGroup.position.set(0, ceilingY - 0.24, -5.22)
    frontPodGroup.rotation.set(0.05, 0, 0, 'YXZ')

    const outerW = 1.38
    const outerH = 0.4
    const blackW = 1.3
    const blackH = 0.345

    // Glossy molded beige ceiling brow curving directly above the housing to catch subtle ceiling reflections
    const ceilingBrowGeo = track(new THREE.ExtrudeGeometry(
        createUpperLedPodShape(outerW + 0.14, outerH + 0.09),
        { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3 }
    ))
    const ceilingBrowMesh = new THREE.Mesh(ceilingBrowGeo, materials.podBeigeTrim)
    ceilingBrowMesh.position.set(0, 0.028, -0.105)
    frontPodGroup.add(ceilingBrowMesh)

    // Outer sculpted curved beige plastic trim border framing the glossy black housing
    const beigeTrimGeo = track(new THREE.ExtrudeGeometry(
        createUpperLedPodShape(outerW, outerH),
        { depth: 0.068, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3 }
    ))
    const beigeTrimMesh = new THREE.Mesh(beigeTrimGeo, materials.podBeigeTrim)
    beigeTrimMesh.position.set(0, 0, -0.068)
    frontPodGroup.add(beigeTrimMesh)

    // Curved glossy piano-black acrylic housing recessed cleanly inside the beige plastic trim
    const glossBlackGeo = track(new THREE.ExtrudeGeometry(
        createUpperLedPodShape(blackW, blackH),
        { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }
    ))
    const glossBlackMesh = new THREE.Mesh(glossBlackGeo, materials.podGlossBlack)
    glossBlackMesh.position.set(0, -0.002, -0.004)
    frontPodGroup.add(glossBlackMesh)

    // Subtle overhead ceiling reflection sheen gliding across the upper surface (above the LED recess)
    const glossSheenMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(blackW * 0.86, blackH * 0.26)),
        materials.podGlossSheen
    )
    glossSheenMesh.position.set(0, blackH * 0.31, 0.0185)
    frontPodGroup.add(glossSheenMesh)

    // Center recessed matte-black aperture & enlarged 6.4:1 (1024×160 padded 128×16 square-pitch) LED screen
    const frontLedRecess = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.8, 0.132, 0.006)),
        materials.ledMatteBlack
    )
    frontLedRecess.position.set(0, -0.02, 0.0195)
    frontPodGroup.add(frontLedRecess)

    const frontLedStrip = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.78, 0.121875)),
        materials.frontLedFace
    )
    frontLedStrip.position.set(0, -0.02, 0.0255)
    frontPodGroup.add(frontLedStrip)

    // 3D white rounded-corner fleet plate reading "VC 3277" centered just above the LED monitor with subtle random offset & tilt
    const plateRandX = (Math.random() - 0.5) * 0.022
    const plateRandY = (Math.random() - 0.5) * 0.008
    const plateRandTilt = (Math.random() - 0.5) * 0.032
    const fleetPlateGroup = new THREE.Group()
    fleetPlateGroup.position.set(plateRandX, 0.097 + plateRandY, 0.0195)
    fleetPlateGroup.rotation.set(0, 0, plateRandTilt)

    const fleetPlateBackingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedRectShape(0.234, 0.052, 0.0085),
        { depth: 0.0036, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2 }
    ))
    const fleetPlateBacking = new THREE.Mesh(fleetPlateBackingGeo, materials.fleetPlateBody)
    fleetPlateGroup.add(fleetPlateBacking)

    const fleetStickerMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.234, 0.052)),
        materials.fleetSticker
    )
    fleetStickerMesh.position.set(0, 0, 0.0054)
    fleetPlateGroup.add(fleetStickerMesh)
    frontPodGroup.add(fleetPlateGroup)

    // Visible silver mounting screws symmetrically flanking the glossy black faceplate perimeter
    const screwHeadGeo = track(new THREE.CylinderGeometry(0.009, 0.009, 0.005, 14))
    const screwSlotGeo = track(new THREE.BoxGeometry(0.009, 0.002, 0.002))
    for (const [sx, sy] of [[-0.34, blackH * 0.365], [0.34, blackH * 0.365], [-0.34, -blackH * 0.35], [0.34, -blackH * 0.35]]) {
        const screw = new THREE.Mesh(screwHeadGeo, materials.silverTrim)
        screw.rotation.x = Math.PI * 0.5
        screw.position.set(sx, sy, 0.02)
        frontPodGroup.add(screw)

        const slot = new THREE.Mesh(screwSlotGeo, materials.darkMetal)
        slot.position.set(sx, sy, 0.023)
        frontPodGroup.add(slot)
    }

    // Subtle small white certification/maker mark on the far-left black panel wing
    const makerMark = new THREE.Mesh(track(new THREE.PlaneGeometry(0.042, 0.028)), materials.makerBadge)
    makerMark.position.set(-0.485, -0.026, 0.02)
    frontPodGroup.add(makerMark)

    // Glowing red rectangular indicator light mounted to the right of the LED screen
    const stopLampHousingGeo = track(new THREE.ExtrudeGeometry(
        createRoundedRectShape(0.104, 0.052, 0.015),
        { depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }
    ))
    const stopLampHousing = new THREE.Mesh(stopLampHousingGeo, materials.stopLampBody)
    stopLampHousing.position.set(0.485, -0.022, 0.008)
    frontPodGroup.add(stopLampHousing)

    const stopLampFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.102, 0.05)),
        materials.stopLamp
    )
    stopLampFace.position.set(0.485, -0.022, 0.026)
    frontPodGroup.add(stopLampFace)

    // Subtle red reflection dot cast onto the curved upper-right beige ceiling trim (exact photo detail!)
    const stopLampTrimReflection = new THREE.Mesh(
        track(new THREE.CircleGeometry(0.022, 14)),
        materials.stopLampTrimGlow
    )
    stopLampTrimReflection.position.set(0.51, 0.095, 0.014)
    frontPodGroup.add(stopLampTrimReflection)

    root.add(frontPodGroup)

    // 8. UPPER-DECK SEATING ROWS (Left side 7 twin rows + Right foreground seat pushed back cleanly below Aux monitor)
    const leftRowZs = [0.15, -0.68, -1.5, -2.32, -3.14, -3.96, -4.78]
    for (const z of leftRowZs) {
        for (const x of [-0.96, -0.52]) {
            const seat = createUpperDeckSeat({ materials, showSticker: true })
            seat.position.set(x, -0.14, z)
            root.add(seat)
        }
    }

    // Keep right foreground twin seats behind the rear stairwell wall & monitor
    const rightRowZs = [0.42, -3.72, -4.52]
    for (const z of rightRowZs) {
        for (const x of [0.56, 1.0]) {
            const seat = createUpperDeckSeat({ materials, showSticker: true })
            seat.position.set(x, -0.14, z)
            root.add(seat)
        }
    }

    // 9. RIGHT-SIDE STAIRCASE WELL: OPEN FRONT ENTRANCE (^ / -Z), REARWARD-DESCENDING STEPS (v / +Z),
    // BALUSTRADE & 3D AUXILIARY MONITOR ON REAR HANDRAIL
    const stairGroup = new THREE.Group()
    const stairRearZ = UPPER_STAIR_LAYOUT.rearZ
    const entranceRearZ = UPPER_STAIR_LAYOUT.entranceRearZ
    const stairFrontZ = UPPER_STAIR_LAYOUT.frontZ
    const balustradeLen = stairRearZ - entranceRearZ
    const balustradeMidZ = (stairRearZ + entranceRearZ) * 0.5
    const stairAisleX = UPPER_STAIR_LAYOUT.aisleX
    const stairWellLeftX = UPPER_STAIR_LAYOUT.wellLeftX
    const stairWellWidth = halfW - stairWellLeftX
    const stairWellCenterX = stairWellLeftX + stairWellWidth * 0.5

    // Dark staircase coaming & inner oak wood paneling along enclosed descending section ONLY (z = -2.46..-0.90)
    // Leaving the most-front bay (z = -3.40..-2.46) completely open as the stair entrance!
    const coaming = new THREE.Mesh(track(new THREE.BoxGeometry(0.075, 0.66, balustradeLen)), materials.darkDash)
    coaming.position.set(0.35, floorY + 0.33, balustradeMidZ)
    stairGroup.add(coaming)

    const stairWood = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.04, 0.62, Math.max(0.2, balustradeLen - 0.08))),
        materials.woodWall
    )
    stairWood.position.set(0.39, floorY + 0.32, balustradeMidZ)
    stairGroup.add(stairWood)

    // Rear modesty partition aligned flush with rear stairwell bulkhead (z = -0.90) behind descending steps
    const stairRearWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.66, 0.075)), materials.darkDash)
    stairRearWall.position.set(0.79, floorY + 0.33, stairRearZ)
    stairGroup.add(stairRearWall)

    const stairRearWood = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.62, 0.03)), materials.woodWall)
    stairRearWood.position.set(0.8, floorY + 0.32, stairRearZ - 0.045)
    stairGroup.add(stairRearWood)

    // Front modesty partition aligned flush with front edge of open stair entrance (z = -3.40) behind front right seats
    const stairFrontWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.66, 0.075)), materials.darkDash)
    stairFrontWall.position.set(0.79, floorY + 0.33, stairFrontZ)
    stairGroup.add(stairFrontWall)

    const stairFrontWood = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.62, 0.03)), materials.woodWall)
    stairFrontWood.position.set(0.8, floorY + 0.32, stairFrontZ + 0.045)
    stairGroup.add(stairFrontWood)

    // Yellow safety edging along the enclosed balustrade side + across the top front-landing step drop-off
    const stairFloorNosing = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.055, 0.012, balustradeLen)),
        materials.yellowNosing
    )
    stairFloorNosing.position.set(0.32, floorY + 0.006, balustradeMidZ)
    stairGroup.add(stairFloorNosing)

    const landingTopNosing = new THREE.Mesh(
        track(new THREE.BoxGeometry(stairWellWidth - 0.02, 0.014, 0.052)),
        materials.yellowNosing
    )
    landingTopNosing.position.set(stairWellCenterX, floorY + 0.007, entranceRearZ - 0.026)
    stairGroup.add(landingTopNosing)

    // Descending staircase steps & enclosed lower stairwell shaft leading rearward (+Z, v direction) from front landing
    const stepCount = 7
    const stepDepth = balustradeLen / stepCount
    const stepRise = 0.2
    const shaftDepth = stepCount * stepRise + 0.28
    const shaftCenterY = floorY - shaftDepth * 0.5

    const stepBlockGeo = track(new THREE.BoxGeometry(stairWellWidth - 0.02, stepRise, stepDepth + 0.02))
    const stepNosingGeo = track(new THREE.BoxGeometry(stairWellWidth - 0.04, 0.016, 0.034))
    for (let i = 0; i < stepCount; i++) {
        const stepTopY = floorY - (i + 1) * stepRise
        const sz = entranceRearZ + (i + 0.5) * stepDepth

        const stepBlock = new THREE.Mesh(stepBlockGeo, materials.darkDash)
        stepBlock.position.set(stairWellCenterX, stepTopY - stepRise * 0.5, sz)
        stairGroup.add(stepBlock)

        const nosing = new THREE.Mesh(stepNosingGeo, materials.yellowNosing)
        nosing.position.set(stairWellCenterX, stepTopY + 0.006, sz + stepDepth * 0.5 - 0.022)
        stairGroup.add(nosing)
    }

    // Enclosed stairwell shaft walls & bottom slab below floorY so no exterior skybox leaks through the floor cutout
    const shaftLeftWall = new THREE.Mesh(
        track(new THREE.PlaneGeometry(balustradeLen, shaftDepth)),
        materials.woodWall
    )
    shaftLeftWall.rotation.y = Math.PI * 0.5
    shaftLeftWall.position.set(stairWellLeftX, shaftCenterY, balustradeMidZ)
    stairGroup.add(shaftLeftWall)

    const shaftRightWall = new THREE.Mesh(
        track(new THREE.PlaneGeometry(balustradeLen, shaftDepth)),
        materials.woodWall
    )
    shaftRightWall.rotation.y = -Math.PI * 0.5
    shaftRightWall.position.set(halfW - 0.01, shaftCenterY, balustradeMidZ)
    stairGroup.add(shaftRightWall)

    const shaftFrontRiser = new THREE.Mesh(
        track(new THREE.PlaneGeometry(stairWellWidth, shaftDepth)),
        materials.darkDash
    )
    shaftFrontRiser.position.set(stairWellCenterX, shaftCenterY, entranceRearZ + 0.01)
    stairGroup.add(shaftFrontRiser)

    const shaftRearWall = new THREE.Mesh(
        track(new THREE.PlaneGeometry(stairWellWidth, shaftDepth)),
        materials.darkDash
    )
    shaftRearWall.rotation.y = Math.PI
    shaftRearWall.position.set(stairWellCenterX, shaftCenterY, stairRearZ - 0.01)
    stairGroup.add(shaftRearWall)

    const shaftBottom = new THREE.Mesh(
        track(new THREE.PlaneGeometry(stairWellWidth, balustradeLen)),
        materials.darkDash
    )
    shaftBottom.rotation.x = -Math.PI * 0.5
    shaftBottom.position.set(stairWellCenterX, floorY - shaftDepth, balustradeMidZ)
    stairGroup.add(shaftBottom)

    // Descending yellow wall handrail along the right side of the stairwell, continuing up across
    // the front landing, bending level forward, and tying into a vertical post between the front guard bars
    const stairRailX = halfW - 0.075
    const stairRailTopY = floorY + 0.75
    const stairRailBendZ = entranceRearZ - 0.33
    const stairRailEnd = new THREE.Vector3(stairRailX, floorY - 0.88, stairRearZ - 0.1)
    const stairRailBend = new THREE.Vector3(stairRailX, stairRailTopY, stairRailBendZ)
    const stairRailFrontJoin = new THREE.Vector3(stairRailX, stairRailTopY, stairFrontZ)

    const addRailSegment = (fromPt, toPt, radius = 0.016) => {
        const delta = new THREE.Vector3().subVectors(toPt, fromPt)
        const seg = new THREE.Mesh(
            track(new THREE.CylinderGeometry(radius, radius, delta.length(), 10)),
            materials.pole
        )
        seg.position.copy(fromPt).add(toPt).multiplyScalar(0.5)
        seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize())
        stairGroup.add(seg)
    }

    // 1. Sloping descending handrail up to landing bend + 2. Horizontal extension forward to front partition
    addRailSegment(stairRailEnd, stairRailBend, 0.016)
    addRailSegment(stairRailBend, stairRailFrontJoin, 0.016)

    // 3. Vertical connector post bridging the lower (floorY + 0.66) and upper (floorY + 0.84) front transverse guard bars
    const frontRailLowerPt = new THREE.Vector3(stairRailX, floorY + 0.66, stairFrontZ)
    const frontRailUpperPt = new THREE.Vector3(stairRailX, floorY + 0.84, stairFrontZ)
    addRailSegment(frontRailLowerPt, frontRailUpperPt, 0.016)

    const stairRailCapGeo = track(new THREE.SphereGeometry(0.017, 10, 10))
    for (const jointPt of [stairRailEnd, stairRailBend, stairRailFrontJoin, frontRailLowerPt, frontRailUpperPt]) {
        const cap = new THREE.Mesh(stairRailCapGeo, materials.pole)
        cap.position.copy(jointPt)
        stairGroup.add(cap)
    }

    for (const frac of [0.12, 0.52, 0.88]) {
        const bp = new THREE.Vector3().lerpVectors(stairRailEnd, stairRailBend, frac)
        const bracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.026, 0.032)), materials.darkMetal)
        bracket.position.set(halfW - 0.038, bp.y, bp.z)
        stairGroup.add(bracket)
    }
    const landingBracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.026, 0.032)), materials.darkMetal)
    landingBracket.position.set(halfW - 0.038, stairRailTopY, (stairRailBendZ + stairFrontZ) * 0.5)
    stairGroup.add(landingBracket)

    // 3 sweeping mustard-yellow stairwell handrails (z = -0.90, -2.46, -3.40; middle -1.68 stanchion removed):
    // Vertical lower shafts rise to guard-rail height (floorY + 1.02), then bow smoothly upward and rightward
    // into the dark ceiling/LED-tube seam gap at x = 0.685. The rear one (z = -0.90) passes cleanly behind the Auxiliary Monitor.
    const stanchionBendY = floorY + 1.02
    const floorFlangeGeo = track(new THREE.CylinderGeometry(0.036, 0.042, 0.022, 12))
    const seamMountGeo = track(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12))
    const upperBowCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(stairAisleX, stanchionBendY, 0),
        new THREE.Vector3(stairAisleX, stanchionBendY + 0.36, 0),
        new THREE.Vector3(stairAisleX + 0.12, ceilingY - 0.24, 0),
        new THREE.Vector3(0.685, ceilingY - 0.018, 0)
    )
    const upperBowGeo = track(new THREE.TubeGeometry(upperBowCurve, 28, 0.02, 12, false))

    // Helper: finds exact X along upperBowCurve at a target Y height so cradle bars clamp flush with zero gaps
    const getBowXAtY = (targetY) => {
        let lo = 0
        let hi = 1
        for (let i = 0; i < 16; i++) {
            const mid = (lo + hi) * 0.5
            if (upperBowCurve.getPoint(mid).y < targetY) lo = mid
            else hi = mid
        }
        return upperBowCurve.getPoint((lo + hi) * 0.5).x
    }

    const allStanchionZs = [...UPPER_STAIR_LAYOUT.stanchionZs, stairFrontZ]
    for (const pz of allStanchionZs) {
        const shaftBottomY = floorY
        const shaftH = stanchionBendY - shaftBottomY

        const stanchion = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.02, 0.02, shaftH, 12)),
            materials.pole
        )
        stanchion.position.set(stairAisleX, shaftBottomY + shaftH * 0.5, pz)
        stairGroup.add(stanchion)

        const floorFlange = new THREE.Mesh(floorFlangeGeo, materials.darkMetal)
        floorFlange.position.set(stairAisleX, floorY + 0.011, pz)
        stairGroup.add(floorFlange)

        const upperBow = new THREE.Mesh(upperBowGeo, materials.pole)
        upperBow.position.set(0, 0, pz)
        stairGroup.add(upperBow)

        const seamMount = new THREE.Mesh(seamMountGeo, materials.darkMetal)
        seamMount.rotation.z = -1.1
        seamMount.position.set(0.682, ceilingY - 0.02, pz)
        stairGroup.add(seamMount)
    }

    // Horizontal double yellow guard rails ONLY along the enclosed stairwell section (z = -2.46 to -0.90)
    const guardRailLen = balustradeLen
    const guardRailMidZ = balustradeMidZ
    for (const ry of [floorY + 0.78, floorY + 1.02]) {
        const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.017, guardRailLen, 12)), materials.pole)
        rail.rotation.x = Math.PI * 0.5
        rail.position.set(stairAisleX, ry, guardRailMidZ)
        stairGroup.add(rail)
    }

    // Transverse yellow guard rails framing both the front entrance partition (z = -3.40) and rear partition (z = -0.90)
    for (const tz of [stairFrontZ, stairRearZ]) {
        for (const ry of [floorY + 0.66, floorY + 0.84]) {
            const guardBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 12)), materials.pole)
            guardBar.rotation.z = Math.PI * 0.5
            guardBar.position.set(0.79, ry, tz)
            stairGroup.add(guardBar)
        }
    }

    // CONCRETE, ENGINEERED KMB AUXILIARY MONITOR MOUNTING CRADLE (strictly at z = -0.90 behind the monitor!)
    const mountZ = stairRearZ
    const monRightX = UPPER_AUX_TV_CONFIG.position.x + UPPER_AUX_TV_CONFIG.bezelWidth * 0.5
    const monBottomY = UPPER_AUX_TV_CONFIG.position.y - UPPER_AUX_TV_CONFIG.bezelHeight * 0.5
    const monTopY = UPPER_AUX_TV_CONFIG.position.y + UPPER_AUX_TV_CONFIG.bezelHeight * 0.5

    const cradleBottomY = monBottomY - 0.024
    const cradleTopY = monTopY + 0.024
    const bottomBowX = getBowXAtY(cradleBottomY)
    const topBowX = getBowXAtY(cradleTopY)

    // Bottom horizontal yellow tubular cradle rail spanning from the curved rear handrail to the right window pillar (1.20)
    const bottomCradleSpan = 1.2 - bottomBowX
    const bottomCradleBar = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.019, 0.019, bottomCradleSpan, 12)),
        materials.pole
    )
    bottomCradleBar.rotation.z = Math.PI * 0.5
    bottomCradleBar.position.set((bottomBowX + 1.2) * 0.5, cradleBottomY, mountZ)
    stairGroup.add(bottomCradleBar)

    // Top horizontal yellow cross-brace spanning from the curved rear handrail behind the monitor to the right pillar (1.20)
    const topCradleSpan = 1.2 - topBowX
    const topCradleBar = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, topCradleSpan, 12)),
        materials.pole
    )
    topCradleBar.rotation.z = Math.PI * 0.5
    topCradleBar.position.set((topBowX + 1.2) * 0.5, cradleTopY, mountZ)
    stairGroup.add(topCradleBar)

    // Extra vertical yellow holder handrail tucked cleanly behind the Auxiliary Monitor,
    // terminating flush inside the bottom and top cradle bars with no protruding ends
    const holderX = topBowX
    const holderBottomY = cradleBottomY
    const holderTopY = cradleTopY
    const holderH = holderTopY - holderBottomY
    const verticalMonitorHolder = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, holderH, 12)),
        materials.pole
    )
    verticalMonitorHolder.position.set(holderX, (holderBottomY + holderTopY) * 0.5, mountZ)
    stairGroup.add(verticalMonitorHolder)

    // Molded T-clamp collars locking the cradle bars onto the curved handrail & right wall-pillar mounting flanges
    for (const [cx, cy] of [[bottomBowX, cradleBottomY], [topBowX, cradleTopY]]) {
        const collar = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.027, 0.027, 0.052, 12)),
            materials.darkMetal
        )
        collar.position.set(cx, cy, mountZ)
        stairGroup.add(collar)

        const wallFlange = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.075, 0.075)), materials.darkMetal)
        wallFlange.position.set(1.2, cy, mountZ)
        stairGroup.add(wallFlange)
    }

    // Twin heavy-duty dark-steel vertical suspension ribs & bottom cradle saddles clamping the monitor rear chassis
    for (const offset of [-0.18, 0.18]) {
        const sx = UPPER_AUX_TV_CONFIG.position.x + offset
        const rearSpine = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.044, cradleTopY - cradleBottomY + 0.02, 0.032)),
            materials.darkMetal
        )
        rearSpine.position.set(sx, (cradleTopY + cradleBottomY) * 0.5, mountZ - 0.014)
        stairGroup.add(rearSpine)

        const bottomSaddle = new THREE.Mesh(track(new THREE.BoxGeometry(0.068, 0.028, 0.064)), materials.darkMetal)
        bottomSaddle.position.set(sx, cradleBottomY + 0.016, mountZ + 0.016)
        stairGroup.add(bottomSaddle)
    }

    // Overhead vertical ceiling drop-hanger rising from top cradle bar directly into the right AC cove ceiling
    const topHangerH = Math.max(0.06, (ceilingY - 0.16) - cradleTopY)
    const topHanger = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, topHangerH, 12)),
        materials.pole
    )
    topHanger.position.set(UPPER_AUX_TV_CONFIG.position.x, cradleTopY + topHangerH * 0.5, mountZ - 0.01)
    stairGroup.add(topHanger)

    const topHangerFlange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.038, 0.042, 0.022, 12)), materials.darkMetal)
    topHangerFlange.position.set(UPPER_AUX_TV_CONFIG.position.x, ceilingY - 0.16, mountZ - 0.01)
    stairGroup.add(topHangerFlange)

    // Right side clamp tab visibly gripping the right edge of the black monitor housing
    const rightSideArm = new THREE.Mesh(
        track(new THREE.BoxGeometry(Math.max(0.03, 1.2 - monRightX), 0.14, 0.05)),
        materials.darkMetal
    )
    rightSideArm.position.set((monRightX + 1.2) * 0.5, UPPER_AUX_TV_CONFIG.position.y, mountZ)
    stairGroup.add(rightSideArm)

    // RIGHT-HAND SIDE 3D AUXILIARY MONITOR HOUSING (EXACT TARGET POSITION FROM PHOTO!)
    const auxTvGroup = new THREE.Group()
    auxTvGroup.position.set(
        UPPER_AUX_TV_CONFIG.position.x,
        UPPER_AUX_TV_CONFIG.position.y,
        UPPER_AUX_TV_CONFIG.position.z
    )
    auxTvGroup.rotation.set(UPPER_AUX_TV_CONFIG.rotationX, UPPER_AUX_TV_CONFIG.rotationY, 0, 'YXZ')

    // Matte-black industrial rectangular bus LCD casing with chamfered rear chassis
    const auxBezel = new THREE.Mesh(
        track(new THREE.BoxGeometry(UPPER_AUX_TV_CONFIG.bezelWidth, UPPER_AUX_TV_CONFIG.bezelHeight, 0.052)),
        materials.tvBezelBlack
    )
    auxBezel.position.set(0, 0, -0.026)
    auxTvGroup.add(auxBezel)

    const auxRearVesa = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.038)), materials.darkMetal)
    auxRearVesa.position.set(0, 0, -0.064)
    auxTvGroup.add(auxRearVesa)

    // Active 5:3 LCD screen plane where the live AuxiliaryDisplayPanel projects
    const auxScreenMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(UPPER_AUX_TV_CONFIG.screenWidth, UPPER_AUX_TV_CONFIG.screenHeight)),
        materials.tvScreenBack
    )
    auxScreenMesh.position.set(0, 0, 0.005)
    auxTvGroup.add(auxScreenMesh)

    stairGroup.add(auxTvGroup)
    root.add(stairGroup)

    // Precompute exact 3D world-space corners [TL, TR, BR, BL] for the right-hand Auxiliary Monitor
    root.updateMatrixWorld(true)

    const hw = UPPER_AUX_TV_CONFIG.screenWidth * 0.5
    const hh = UPPER_AUX_TV_CONFIG.screenHeight * 0.5
    const auxScreenCornersWorld = [
        new THREE.Vector3(-hw, hh, 0.003),
        new THREE.Vector3(hw, hh, 0.003),
        new THREE.Vector3(hw, -hh, 0.003),
        new THREE.Vector3(-hw, -hh, 0.003),
    ].map((pt) => auxScreenMesh.localToWorld(pt))

    // 10. Balanced Upper-Deck Day / Night Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
        isLight ? 0xffffff : 0xdbeafe,
        isLight ? 0x8f7a64 : 0x2a241f,
        isLight ? 1.55 : 0.85
    )
    root.add(hemiLight)

    const sunDirLight = new THREE.DirectionalLight(isLight ? 0xfffaf0 : 0x93c5fd, isLight ? 1.25 : 0.36)
    sunDirLight.position.set(-1.4, 2.2, 1.4)
    root.add(sunDirLight)

    const coveLights = [0.2, -1.8, -3.8].map((z) => {
        const pl = new THREE.PointLight(0xf6f9ff, isLight ? 0.66 : 1.18, 5.8, 1.35)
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
        materials.sideBackdrop.map = nextTextures.sideExt
        materials.sideBackdrop.needsUpdate = true

        materials.ledTube.emissiveIntensity = nextIsLight ? 0.92 : 1.48
        materials.podGlossSheen.opacity = nextIsLight ? 0.24 : 0.14
        materials.windowGlass.color.setHex(nextIsLight ? 0xdbeafe : 0x1e293b)
        materials.windowGlass.opacity = nextIsLight ? 0.12 : 0.3
        hemiLight.color.setHex(nextIsLight ? 0xffffff : 0xdbeafe)
        hemiLight.groundColor.setHex(nextIsLight ? 0x8f7a64 : 0x2a241f)
        hemiLight.intensity = nextIsLight ? 1.55 : 0.85
        sunDirLight.color.setHex(nextIsLight ? 0xfffaf0 : 0x93c5fd)
        sunDirLight.intensity = nextIsLight ? 1.25 : 0.36
        for (const pl of coveLights) {
            pl.intensity = nextIsLight ? 0.66 : 1.18
        }
    }

    const setStopPressed = (pressed) => {
        materials.bellFace.emissive.setHex(pressed ? 0xef4444 : 0x000000)
        materials.bellFace.emissiveIntensity = pressed ? 0.95 : 0
        materials.stopLamp.color.setHex(pressed ? 0xffffff : 0x4a0d12)
        materials.stopLamp.emissiveIntensity = pressed ? 1.15 : 0
        materials.stopLampBody.color.setHex(pressed ? 0x991118 : 0x3b0a0e)
        materials.stopLampBody.emissiveIntensity = pressed ? 0.55 : 0
        materials.stopLampTrimGlow.opacity = pressed ? 0.32 : 0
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
        tvScreenCornersWorld: null,
        auxScreenCornersWorld,
        setTheme,
        setStopPressed,
        updateLedDisplay,
        dispose,
    }
}
