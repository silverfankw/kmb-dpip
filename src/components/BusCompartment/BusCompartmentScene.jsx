import { memo, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Background } from '@components/Layout/Background'
import { buildCabinScene, TV_MOUNT_CONFIG } from './buildCabinScene'
import {
    buildUpperDeckScene,
    UPPER_AUX_TV_CONFIG,
} from './buildUpperDeckScene'
import { computeCssMatrix3d } from './homographyMatrix'
import {
    CAMERA_PAN_LIMITS,
    CAMERA_ZOOM_LIMITS,
    DEFAULT_COMPARTMENT_VARIANT,
    clampCameraPitch,
    clampCameraYaw,
    clampCameraZoom,
    computePinchZoom,
    getCameraViewpointConfig,
} from './busCompartmentProjection'
import '@styles/layout/busCompartment.css'

const CAMERA_FOV = 58

const projectPlaneToElement = ({
    element,
    corners,
    virtualWidth,
    virtualHeight,
    camera,
    vpW,
    vpH,
    scratchVec,
    projectedCorners,
}) => {
    if (!element) return
    if (!corners || corners.length !== 4) {
        element.style.visibility = 'hidden'
        return
    }

    let offscreen = false
    for (let i = 0; i < 4; i++) {
        scratchVec.copy(corners[i]).project(camera)
        if (!Number.isFinite(scratchVec.x) || !Number.isFinite(scratchVec.y) || scratchVec.z > 1) {
            offscreen = true
            break
        }
        projectedCorners[i].x = (scratchVec.x * 0.5 + 0.5) * vpW
        projectedCorners[i].y = (-scratchVec.y * 0.5 + 0.5) * vpH
    }

    if (offscreen) {
        element.style.visibility = 'hidden'
        return
    }

    const matrix = computeCssMatrix3d(virtualWidth, virtualHeight, projectedCorners)
    if (!matrix) {
        element.style.visibility = 'hidden'
        return
    }

    element.style.visibility = 'visible'
    element.style.transform = matrix
}

export const BusCompartmentScene = memo(function BusCompartmentScene({
    variant = DEFAULT_COMPARTMENT_VARIANT,
    uiMode = 'night',
    company = 'kmb',
    stopPressed = false,
    currentStopZh = '',
    currentStopEn = '',
    stopSyncKey = '',
    mainContent = null,
    auxContent = null,
}) {
    const stageRef = useRef(null)
    const canvasHostRef = useRef(null)
    const mainProjectorRef = useRef(null)
    const auxProjectorRef = useRef(null)
    const sceneApiRef = useRef(null)
    const initialConfigRef = useRef({
        variant,
        isLight: uiMode === 'light',
        stopPressed,
        currentStopZh,
        currentStopEn,
        stopSyncKey,
    })
    const [webglFailed, setWebglFailed] = useState(false)
    const isLight = uiMode === 'light'
    const isUpperDeck = variant === 'upper-deck'

    // Initialize WebGLRenderer & base Three.js scene once
    useEffect(() => {
        const stageEl = stageRef.current
        const container = canvasHostRef.current
        if (!stageEl || !container || webglFailed) return

        let renderer
        try {
            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: false,
                powerPreference: 'high-performance',
            })
        } catch {
            setWebglFailed(true)
            return
        }

        const initial = initialConfigRef.current
        const initVp = getCameraViewpointConfig(initial.variant)

        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = initial.isLight ? 1.06 : 1.0
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

        const rect = container.getBoundingClientRect()
        const initW = Math.max(1, rect.width || window.innerWidth)
        const initH = Math.max(1, rect.height || window.innerHeight)
        renderer.setSize(initW, initH, false)
        renderer.domElement.className = 'bus-compartment-canvas'
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        scene.background = new THREE.Color(initial.isLight ? 0xd9e3ec : 0x090d16)
        scene.fog = new THREE.FogExp2(initial.isLight ? 0xe2e6ea : 0x0d121d, initial.isLight ? 0.018 : 0.034)

        const initPitch = initVp.basePitch ?? 0
        const camera = new THREE.PerspectiveCamera(CAMERA_FOV, initW / initH, 0.08, 28)
        camera.position.set(initVp.cameraX, initVp.baseCamY, initVp.cameraZ)
        camera.rotation.order = 'YXZ'
        camera.rotation.set(initPitch, 0, 0)

        const scratchVec = new THREE.Vector3()
        const projectedCorners = [
            { x: 0, y: 0 },
            { x: 0, y: 0 },
            { x: 0, y: 0 },
            { x: 0, y: 0 },
        ]

        const state = {
            renderer,
            scene,
            camera,
            cabin: null,
            activeDeck: null,
            isLight: initial.isLight,
            stopPressed: initial.stopPressed,
            stopZh: initial.currentStopZh,
            stopEn: initial.currentStopEn,
            stopSyncKey: initial.stopSyncKey,
            camX: initVp.cameraX,
            camY: initVp.baseCamY,
            camZ: initVp.cameraZ,
            basePitch: initPitch,
            yaw: 0,
            targetYaw: 0,
            pitch: initPitch,
            targetPitch: initPitch,
            zoom: CAMERA_ZOOM_LIMITS.minZoom,
            targetZoom: CAMERA_ZOOM_LIMITS.minZoom,
            isDragging: false,
            dragPointerId: null,
            lastDragX: 0,
            lastDragY: 0,
            activePointers: new Map(),
            isPinching: false,
            pinchStartDistance: 0,
            pinchStartZoom: CAMERA_ZOOM_LIMITS.minZoom,
            lastPinchMidX: 0,
            lastPinchMidY: 0,
            pointerTargetX: 0,
            pointerTargetY: 0,
            pointerX: 0,
            pointerY: 0,
            reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false,
            frameId: null,
            disposed: false,
            wake: null,
        }

        const renderFrame = (nowMs) => {
            state.frameId = null
            if (state.disposed) return
            if (document.hidden || document.fullscreenElement) return

            const vpRect = container.getBoundingClientRect()
            const vpW = Math.max(1, vpRect.width || window.innerWidth)
            const vpH = Math.max(1, vpRect.height || window.innerHeight)

            const canvas = renderer.domElement
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            if (
                Math.abs(canvas.width - Math.round(vpW * dpr)) > 1 ||
                Math.abs(canvas.height - Math.round(vpH * dpr)) > 1
            ) {
                renderer.setPixelRatio(dpr)
                renderer.setSize(vpW, vpH, false)
            }

            const lerpFactor = state.reducedMotion ? 1 : 0.16
            state.pointerX += (state.pointerTargetX - state.pointerX) * lerpFactor
            state.pointerY += (state.pointerTargetY - state.pointerY) * lerpFactor
            const yawLerp = state.reducedMotion ? 1 : (state.isDragging ? 0.36 : 0.18)
            state.yaw += (state.targetYaw - state.yaw) * yawLerp
            state.pitch += (state.targetPitch - state.pitch) * yawLerp
            const zoomLerp = state.reducedMotion ? 1 : 0.2
            state.zoom += (state.targetZoom - state.zoom) * zoomLerp

            const aspect = vpW / vpH
            const aspectChanged = Math.abs(camera.aspect - aspect) > 1e-4
            const zoomChanged = Math.abs(camera.zoom - state.zoom) > 1e-4
            if (aspectChanged || zoomChanged) {
                camera.aspect = aspect
                camera.zoom = state.zoom
                camera.updateProjectionMatrix()
            }

            const t = nowMs * 0.001
            const swayX = state.reducedMotion ? 0 : Math.sin(t * 0.85) * 0.0035
            const swayY = state.reducedMotion ? 0 : Math.sin(t * 1.65) * 0.0024 + Math.cos(t * 0.7) * 0.0016

            camera.position.set(
                state.camX + state.pointerX + swayX,
                state.camY + state.pointerY + swayY,
                state.camZ
            )
            camera.rotation.set(state.pitch, state.yaw, 0)

            state.cabin?.updateLedDisplay?.({
                stopZh: state.stopZh,
                stopEn: state.stopEn,
                syncKey: state.stopSyncKey,
                nowMs,
                reducedMotion: state.reducedMotion,
            })

            renderer.render(scene, camera)
            camera.updateMatrixWorld()

            projectPlaneToElement({
                element: mainProjectorRef.current,
                corners: state.cabin?.tvScreenCornersWorld,
                virtualWidth: TV_MOUNT_CONFIG.virtualWidth,
                virtualHeight: TV_MOUNT_CONFIG.virtualHeight,
                camera,
                vpW,
                vpH,
                scratchVec,
                projectedCorners,
            })

            projectPlaneToElement({
                element: auxProjectorRef.current,
                corners: state.cabin?.auxScreenCornersWorld,
                virtualWidth: UPPER_AUX_TV_CONFIG.virtualWidth,
                virtualHeight: UPPER_AUX_TV_CONFIG.virtualHeight,
                camera,
                vpW,
                vpH,
                scratchVec,
                projectedCorners,
            })

            const stillSettling =
                Math.abs(state.targetYaw - state.yaw) > 0.0004 ||
                Math.abs(state.targetPitch - state.pitch) > 0.0004 ||
                Math.abs(state.targetZoom - state.zoom) > 0.0004 ||
                Math.abs(state.pointerTargetX - state.pointerX) > 0.0004 ||
                Math.abs(state.pointerTargetY - state.pointerY) > 0.0004

            if (!state.reducedMotion || stillSettling) {
                state.frameId = requestAnimationFrame(renderFrame)
            }
        }

        const wake = () => {
            if (state.frameId === null && !state.disposed && !document.hidden && !document.fullscreenElement) {
                state.frameId = requestAnimationFrame(renderFrame)
            }
        }
        state.wake = wake
        sceneApiRef.current = state

        const getPinchMetrics = () => {
            const iterator = state.activePointers.values()
            const p0 = iterator.next().value
            const p1 = iterator.next().value
            if (!p0 || !p1) return null
            return {
                distance: Math.max(1, Math.hypot(p1.x - p0.x, p1.y - p0.y)),
                midX: (p0.x + p1.x) * 0.5,
                midY: (p0.y + p1.y) * 0.5,
            }
        }

        const handlePointerMove = (event) => {
            if (state.activePointers.has(event.pointerId)) {
                state.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
                if (state.isPinching && state.activePointers.size >= 2) {
                    const metrics = getPinchMetrics()
                    if (metrics) {
                        state.targetZoom = computePinchZoom(
                            state.pinchStartZoom,
                            state.pinchStartDistance,
                            metrics.distance
                        )
                        const dx = metrics.midX - state.lastPinchMidX
                        const dy = metrics.midY - state.lastPinchMidY
                        state.lastPinchMidX = metrics.midX
                        state.lastPinchMidY = metrics.midY
                        state.targetYaw = clampCameraYaw(state.targetYaw + dx * CAMERA_PAN_LIMITS.dragSensitivity * 0.65)
                        state.targetPitch = clampCameraPitch(state.targetPitch + dy * CAMERA_PAN_LIMITS.pitchSensitivity * 0.65)
                        wake()
                    }
                    return
                }
                if (state.isDragging && event.pointerId === state.dragPointerId) {
                    const dx = event.clientX - state.lastDragX
                    const dy = event.clientY - state.lastDragY
                    state.lastDragX = event.clientX
                    state.lastDragY = event.clientY
                    state.targetYaw = clampCameraYaw(state.targetYaw + dx * CAMERA_PAN_LIMITS.dragSensitivity)
                    state.targetPitch = clampCameraPitch(state.targetPitch + dy * CAMERA_PAN_LIMITS.pitchSensitivity)
                    wake()
                    return
                }
            }
            if (state.reducedMotion || event.pointerType === 'touch') return
            const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1
            const ny = 1 - (event.clientY / Math.max(1, window.innerHeight)) * 2
            state.pointerTargetX = nx * 0.024
            state.pointerTargetY = ny * 0.014
            wake()
        }

        const handlePointerDown = (event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return
            state.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
            try {
                stageEl.setPointerCapture(event.pointerId)
            } catch {
                // Ignore if pointer capture is unavailable
            }

            if (state.activePointers.size === 1) {
                state.isPinching = false
                state.isDragging = true
                state.dragPointerId = event.pointerId
                state.lastDragX = event.clientX
                state.lastDragY = event.clientY
                stageEl.dataset.dragging = 'true'
            } else if (state.activePointers.size === 2) {
                const metrics = getPinchMetrics()
                state.isDragging = false
                state.dragPointerId = null
                state.isPinching = true
                state.pinchStartDistance = metrics ? metrics.distance : 1
                state.pinchStartZoom = state.targetZoom
                state.lastPinchMidX = metrics ? metrics.midX : event.clientX
                state.lastPinchMidY = metrics ? metrics.midY : event.clientY
                stageEl.dataset.dragging = 'true'
            }
            wake()
        }

        const finishDrag = (event) => {
            const pointerId = event?.pointerId
            if (pointerId != null) {
                state.activePointers.delete(pointerId)
                try {
                    if (stageEl.hasPointerCapture(pointerId)) {
                        stageEl.releasePointerCapture(pointerId)
                    }
                } catch {
                    // Ignore pointer release errors
                }
            } else {
                state.activePointers.clear()
            }

            if (state.isPinching) {
                if (state.activePointers.size >= 2) {
                    const metrics = getPinchMetrics()
                    if (metrics) {
                        state.pinchStartDistance = metrics.distance
                        state.pinchStartZoom = state.targetZoom
                        state.lastPinchMidX = metrics.midX
                        state.lastPinchMidY = metrics.midY
                    }
                    wake()
                    return
                }
                state.isPinching = false
                state.pinchStartDistance = 0
                if (state.activePointers.size === 1) {
                    const [remainingId, pos] = state.activePointers.entries().next().value
                    state.isDragging = true
                    state.dragPointerId = remainingId
                    state.lastDragX = pos.x
                    state.lastDragY = pos.y
                    wake()
                    return
                }
                state.isDragging = false
                state.dragPointerId = null
                delete stageEl.dataset.dragging
                wake()
                return
            }

            if (!state.isDragging || (pointerId != null && pointerId !== state.dragPointerId)) return
            state.isDragging = false
            delete stageEl.dataset.dragging
            state.dragPointerId = null
            wake()
        }

        const handleTouchMove = (event) => {
            if (event.touches.length >= 2) {
                event.preventDefault()
            }
        }

        const handleWheel = (event) => {
            if (!Number.isFinite(event.deltaY) || event.deltaY === 0) return
            const nextZoom = clampCameraZoom(
                state.targetZoom - event.deltaY * CAMERA_ZOOM_LIMITS.wheelSensitivity
            )
            const isAdjustingZoom = Math.abs(nextZoom - state.targetZoom) > 1e-5
            if (isAdjustingZoom || state.targetZoom > CAMERA_ZOOM_LIMITS.minZoom) {
                event.preventDefault()
            }
            if (isAdjustingZoom) {
                state.targetZoom = nextZoom
                wake()
            }
        }

        const handleDoubleClick = () => {
            state.targetYaw = 0
            state.targetPitch = state.basePitch
            state.targetZoom = CAMERA_ZOOM_LIMITS.minZoom
            wake()
        }

        const handleViewportChange = () => wake()

        const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
        const handleMotionChange = (e) => {
            state.reducedMotion = e.matches
            if (e.matches) {
                state.pointerTargetX = 0
                state.pointerTargetY = 0
            }
            wake()
        }

        const resizeObserver = new ResizeObserver(wake)
        resizeObserver.observe(container)

        stageEl.addEventListener('pointerdown', handlePointerDown)
        stageEl.addEventListener('pointerup', finishDrag)
        stageEl.addEventListener('pointercancel', finishDrag)
        stageEl.addEventListener('lostpointercapture', finishDrag)
        stageEl.addEventListener('touchmove', handleTouchMove, { passive: false })
        stageEl.addEventListener('wheel', handleWheel, { passive: false })
        stageEl.addEventListener('dblclick', handleDoubleClick)
        window.addEventListener('resize', handleViewportChange, { passive: true })
        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        document.addEventListener('visibilitychange', handleViewportChange)
        document.addEventListener('fullscreenchange', handleViewportChange)
        motionQuery?.addEventListener?.('change', handleMotionChange)

        return () => {
            state.disposed = true
            if (state.frameId !== null) cancelAnimationFrame(state.frameId)
            resizeObserver.disconnect()
            stageEl.removeEventListener('pointerdown', handlePointerDown)
            stageEl.removeEventListener('pointerup', finishDrag)
            stageEl.removeEventListener('pointercancel', finishDrag)
            stageEl.removeEventListener('lostpointercapture', finishDrag)
            stageEl.removeEventListener('touchmove', handleTouchMove)
            stageEl.removeEventListener('wheel', handleWheel)
            stageEl.removeEventListener('dblclick', handleDoubleClick)
            window.removeEventListener('resize', handleViewportChange)
            window.removeEventListener('pointermove', handlePointerMove)
            document.removeEventListener('visibilitychange', handleViewportChange)
            document.removeEventListener('fullscreenchange', handleViewportChange)
            motionQuery?.removeEventListener?.('change', handleMotionChange)

            state.cabin?.dispose()
            renderer.dispose()
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement)
            }
            sceneApiRef.current = null
        }
    }, [webglFailed])

    // Build / switch deck cabin ('lower-front' | 'upper-deck') cleanly
    useEffect(() => {
        const api = sceneApiRef.current
        if (!api) return

        const vp = getCameraViewpointConfig(variant)
        if (api.cabin) {
            api.scene.remove(api.cabin.group)
            api.cabin.dispose()
        }

        const cabin = vp.deck === 'upper'
            ? buildUpperDeckScene({ isLight: api.isLight })
            : buildCabinScene({ isLight: api.isLight })
        cabin.setStopPressed(api.stopPressed)
        cabin.updateLedDisplay?.({
            stopZh: api.stopZh,
            stopEn: api.stopEn,
            syncKey: api.stopSyncKey,
            nowMs: performance.now(),
            reducedMotion: api.reducedMotion,
        })

        const nextBasePitch = vp.basePitch ?? 0
        api.cabin = cabin
        api.activeDeck = vp.deck
        api.camX = vp.cameraX
        api.camY = vp.baseCamY
        api.camZ = vp.cameraZ
        api.basePitch = nextBasePitch
        api.yaw = 0
        api.targetYaw = 0
        api.pitch = nextBasePitch
        api.targetPitch = nextBasePitch
        api.zoom = CAMERA_ZOOM_LIMITS.minZoom
        api.targetZoom = CAMERA_ZOOM_LIMITS.minZoom
        api.camera.zoom = CAMERA_ZOOM_LIMITS.minZoom
        api.camera.updateProjectionMatrix()
        api.scene.add(cabin.group)
        api.wake?.()
    }, [variant])

    // Update Day / Night lighting & atmosphere in-place without rebuilding geometry
    useEffect(() => {
        const api = sceneApiRef.current
        if (!api || api.isLight === isLight) return
        api.isLight = isLight
        api.renderer.toneMappingExposure = isLight ? 1.06 : 1.0
        api.scene.background.setHex(isLight ? 0xd9e3ec : 0x090d16)
        api.scene.fog.color.setHex(isLight ? 0xe2e6ea : 0x0d121d)
        api.scene.fog.density = isLight ? 0.018 : 0.034
        api.cabin?.setTheme(isLight)
        api.wake?.()
    }, [isLight])

    // Update Stop Bell indicator lamps in-place
    useEffect(() => {
        const api = sceneApiRef.current
        if (!api) return
        api.stopPressed = stopPressed
        api.cabin?.setStopPressed(stopPressed)
        api.wake?.()
    }, [stopPressed])

    // Update 128×16 amber LED dot-matrix stop display whenever current stop changes
    useEffect(() => {
        const api = sceneApiRef.current
        if (!api) return
        api.stopZh = currentStopZh
        api.stopEn = currentStopEn
        api.stopSyncKey = stopSyncKey
        api.cabin?.updateLedDisplay?.({
            stopZh: currentStopZh,
            stopEn: currentStopEn,
            syncKey: stopSyncKey,
            nowMs: performance.now(),
            reducedMotion: api.reducedMotion,
        })
        api.wake?.()
    }, [currentStopZh, currentStopEn, stopSyncKey])

    // Keep zh/en LED cycling active even when prefers-reduced-motion pauses continuous sway
    useEffect(() => {
        const timer = setInterval(() => {
            const api = sceneApiRef.current
            if (api?.reducedMotion) {
                api.wake?.()
            }
        }, 500)
        return () => clearInterval(timer)
    }, [])

    // Re-sync monitor projections whenever embedded monitor contents change
    useEffect(() => {
        sceneApiRef.current?.wake?.()
    }, [mainContent, auxContent])

    if (webglFailed) {
        return <Background uiMode={uiMode} company={company} />
    }

    return (
        <div
            ref={stageRef}
            className="bus-compartment-stage"
            data-theme={uiMode}
            data-variant={variant}
        >
            <div
                ref={canvasHostRef}
                aria-hidden="true"
                className="bus-compartment-canvas-host"
            />
            {!isUpperDeck && mainContent && (
                <div
                    ref={mainProjectorRef}
                    className="bus-tv-projector"
                    data-theme={uiMode}
                    style={{
                        width: `${TV_MOUNT_CONFIG.virtualWidth}px`,
                        height: `${TV_MOUNT_CONFIG.virtualHeight}px`,
                    }}
                >
                    <div
                        className="bus-tv-static-parent"
                        style={{
                            width: `${TV_MOUNT_CONFIG.virtualWidth}px`,
                            height: `${TV_MOUNT_CONFIG.virtualHeight}px`,
                        }}
                    >
                        {mainContent}
                    </div>
                    <div className="bus-tv-glare" aria-hidden="true" />
                </div>
            )}
            {isUpperDeck && auxContent && (
                <div
                    ref={auxProjectorRef}
                    className="bus-tv-projector bus-tv-projector--aux"
                    data-theme={uiMode}
                    style={{
                        width: `${UPPER_AUX_TV_CONFIG.virtualWidth}px`,
                        height: `${UPPER_AUX_TV_CONFIG.virtualHeight}px`,
                    }}
                >
                    <div
                        className="bus-tv-static-parent"
                        style={{
                            width: `${UPPER_AUX_TV_CONFIG.virtualWidth}px`,
                            height: `${UPPER_AUX_TV_CONFIG.virtualHeight}px`,
                        }}
                    >
                        {auxContent}
                    </div>
                    <div className="bus-tv-glare" aria-hidden="true" />
                </div>
            )}
        </div>
    )
})

export default BusCompartmentScene
