import '@styles/mainPanel/mainDisplayPanel.css'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { shallowEqual, useSelector } from "react-redux"

import { LoadingSpinner } from '@components'
import { usePageVisibility } from '@hooks'
import { buildRouteSelectionKey } from '@store/storeConfig'
import { resolveWelcomeStop } from '@utils/routeData/routeDataAdapters'
import {
    buildStopDisplaySyncKey,
    getStopRawEn,
    getStopRawZh,
} from '@utils/routeData/stopNameFormatters'
import {
    RouteDisplayHeading,
    FullStopProgress,
    CompactStopProgress,
} from '@components/DPIP'
import { MainStopNameDisplay } from './MainStopNameDisplay'
import { computeRotatedBoxFitScale } from './stopProgressFit'
import {
    DISPLAY_STAGE_INTERVAL,
    STOP_PROGRESS_WINDOW_SIZE,
    WIDE_STOP_PROGRESS_WINDOW_SIZE,
    getStopProgressPages,
} from './mainPanelConfig'

const EMPTY_STOPS = []

export const MainDisplayPanel = memo(function MainDisplayPanel({ monitorStyle, screenTarget, isWide = false }) {
    const progressDisplayRef = useRef(null)
    const { routeDetail, currentStopIndex, isLoading } = useSelector(state => ({
        routeDetail: state.routeSelection.routeDetail,
        currentStopIndex: state.routeSelection.currentStopIndex,
        isLoading: state.routeSelection.isLoading,
    }), shallowEqual)
    const { showHandrailNotice, showMindDoorNotice, stopPressed, driverInfo } = useSelector(state => ({
        showHandrailNotice: state.userPreference.showHandrailNotice,
        showMindDoorNotice: state.userPreference.showMindDoorNotice,
        stopPressed: state.userPreference.stopPressed,
        driverInfo: state.userPreference.driverInfo,
    }), shallowEqual)
    const welcomeStops = useSelector(state => state.route.welcomeStops)

    const stops = routeDetail?.stops ?? EMPTY_STOPS
    const stopCount = stops.length
    const isFirstStop = stopCount > 0 && currentStopIndex === 0
    const routeKey = buildRouteSelectionKey(routeDetail)
    const isPageVisible = usePageVisibility()
    const [isHeadingStageZero, setIsHeadingStageZero] = useState(true)
    const handleHeadingStageChange = useCallback(stage => {
        setIsHeadingStageZero(stage === 0)
    }, [])
    const [{ stage: displayStage, pageOffset }, setDisplayCycle] = useState({ stage: 0, pageOffset: 0 })
    const progressPages = useMemo(
        () => getStopProgressPages(stopCount, isWide ? WIDE_STOP_PROGRESS_WINDOW_SIZE : STOP_PROGRESS_WINDOW_SIZE),
        [stopCount, isWide]
    )
    const currentPageIndex = progressPages.findIndex(page => currentStopIndex < page.end || page.end === stopCount)
    const remainingPageCount = progressPages.length - currentPageIndex
    const firstStopRef = useRef(isFirstStop)
    const activeDisplayStage = isFirstStop && displayStage === 2 ? 0 : displayStage
    const displayLanguage = activeDisplayStage === 1 ? 'en' : 'zh'
    const isStageZeroWithNextStop = !isWide && !isFirstStop && isHeadingStageZero

    useEffect(() => {
        firstStopRef.current = isFirstStop
        if (isFirstStop) setDisplayCycle(cycle => cycle.stage === 2 ? { ...cycle, stage: 0 } : cycle)
    }, [isFirstStop])

    useEffect(() => {
        setDisplayCycle({ stage: 0, pageOffset: 0 })
    }, [routeKey, isLoading, stopCount, currentPageIndex, remainingPageCount])

    useEffect(() => {
        if (isLoading || !stopCount || !isPageVisible) return

        const timer = setInterval(() => {
            setDisplayCycle(cycle => {
                const pageOffset = (cycle.pageOffset + 1) % remainingPageCount
                return {
                    stage: pageOffset === 0
                        ? (cycle.stage + 1) % (firstStopRef.current ? 2 : 3)
                        : cycle.stage,
                    pageOffset,
                }
            })
        }, DISPLAY_STAGE_INTERVAL / remainingPageCount)
        return () => clearInterval(timer)
    }, [routeKey, isLoading, stopCount, remainingPageCount, isPageVisible])

    const { start: windowStart, end: windowEnd, leadingCount, trailingCount } =
        progressPages[currentPageIndex + pageOffset % remainingPageCount]
    const visibleStops = useMemo(
        () => stops.slice(windowStart, windowEnd),
        [stops, windowStart, windowEnd]
    )
    const isShortFullStopRoute = stopCount > 0 && stopCount <= 10
    const isMultiSectionFullStopRoute = progressPages.length > 1
    const isDenseFullStopPage = visibleStops.length > 36
    const progressRowWidthRatio = windowStart > 0
        ? (visibleStops.length + leadingCount + trailingCount) /
            (isWide ? WIDE_STOP_PROGRESS_WINDOW_SIZE : STOP_PROGRESS_WINDOW_SIZE)
        : 1

    useLayoutEffect(() => {
        const display = progressDisplayRef.current
        if (isLoading || activeDisplayStage !== 1 || !display) return

        const getOffsetRelativeToRoot = (node, root) => {
            let x = 0
            let y = 0
            let current = node
            while (current && current !== root) {
                x += current.offsetLeft
                y += current.offsetTop
                const parent = current.offsetParent
                if (!parent || !root.contains(parent)) break
                if (parent !== root) {
                    x += parent.clientLeft
                    y += parent.clientTop
                }
                current = parent
            }
            return { x, y }
        }

        const fitEnglishStopNames = () => {
            const texts = Array.from(display.querySelectorAll('.stop-name--english'))
            for (const text of texts) {
                if (text.style.getPropertyValue('--stop-name-en-fit') !== '1') {
                    text.style.setProperty('--stop-name-en-fit', '1')
                }
            }

            const projector = display.closest('.bus-tv-projector')
            if (projector) {
                const displayWidth = display.clientWidth
                const displayHeight = display.clientHeight
                if (!displayWidth || !displayHeight) return

                const displayPos = getOffsetRelativeToRoot(display, projector)
                const measurements = texts.map(text => {
                    const marker = text.parentElement
                    const markerPos = getOffsetRelativeToRoot(marker, projector)
                    const markerLeft = (markerPos.x - displayPos.x) - marker.offsetWidth * 0.5
                    const markerTop = (markerPos.y - displayPos.y) - marker.offsetHeight * 0.5
                    const textStyle = window.getComputedStyle(text)
                    const [originX = 0, originY = 0] = textStyle.transformOrigin.split(' ').map(parseFloat)
                    const pivotX = markerLeft + text.offsetLeft + originX
                    const pivotY = markerTop + text.offsetTop + originY
                    const enScaleX = parseFloat(text.style.getPropertyValue('--stop-name-en-scale-x')) || 1
                    const parsedRotate = parseFloat(textStyle.rotate)
                    const angleDeg = Number.isFinite(parsedRotate) ? parsedRotate : -70
                    const isWrapped = Boolean(text.firstElementChild?.classList?.contains('stop-progress__english-wrapped'))
                    const scale = computeRotatedBoxFitScale({
                        pivotX,
                        pivotY,
                        originX,
                        originY,
                        width: text.offsetWidth,
                        height: text.offsetHeight,
                        scaleX: enScaleX,
                        visualScaleY: isWrapped ? 0.66 : 1,
                        angleDeg,
                        containerWidth: displayWidth,
                    })
                    return { text, value: String(scale) }
                })

                for (const { text, value } of measurements) {
                    if (text.style.getPropertyValue('--stop-name-en-fit') !== value) {
                        text.style.setProperty('--stop-name-en-fit', value)
                    }
                }
                return
            }

            const bounds = display.getBoundingClientRect()
            if (!bounds.width || !bounds.height) return

            const scaleX = display.clientWidth > 0 ? bounds.width / display.clientWidth : 1
            const scaleY = display.clientHeight > 0 ? bounds.height / display.clientHeight : 1

            const measurements = texts.map(text => {
                const marker = text.parentElement.getBoundingClientRect()
                const [originX, originY] = window.getComputedStyle(text).transformOrigin.split(' ').map(parseFloat)
                const x = marker.left + (text.offsetLeft + originX) * scaleX
                const y = marker.top + (text.offsetTop + originY) * scaleY
                const name = text.getBoundingClientRect()
                const scale = Math.max(0, Math.min(
                    1,
                    name.top < bounds.top + 2 ? (y - bounds.top - 2) / (y - name.top) : 1,
                    name.right > bounds.right - 2 ? (bounds.right - x - 2) / (name.right - x) : 1
                ))
                return { text, value: String(scale) }
            })

            for (const { text, value } of measurements) {
                if (text.style.getPropertyValue('--stop-name-en-fit') !== value) {
                    text.style.setProperty('--stop-name-en-fit', value)
                }
            }
        }

        let disposed = false
        let pendingFrame = null
        const scheduleFit = () => {
            if (disposed || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                if (!disposed) fitEnglishStopNames()
            })
        }

        fitEnglishStopNames()
        const observer = new ResizeObserver(scheduleFit)
        observer.observe(display)
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleFit)
        }
        return () => {
            disposed = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [isLoading, activeDisplayStage, routeKey, windowStart, windowEnd, isWide, isShortFullStopRoute, isDenseFullStopPage])

    const activeMainStop = useMemo(() => {
        if (!isFirstStop) return stops[currentStopIndex]
        const welcomeStop = resolveWelcomeStop(routeDetail?.route, welcomeStops)
        return routeDetail?.firstStopWelcome?.id === welcomeStop.id
            ? routeDetail.firstStopWelcome
            : welcomeStop
    }, [isFirstStop, stops, currentStopIndex, routeDetail, welcomeStops])
    const stopSyncKey = buildStopDisplaySyncKey({
        routeKey,
        stopIndex: currentStopIndex,
        zhRaw: getStopRawZh(activeMainStop),
        enRaw: getStopRawEn(activeMainStop),
    })

    const panelClassName = [
        "main-display-panel",
        isWide && "main-display-panel--wide",
        isFirstStop && "main-display-panel--first-stop",
        isStageZeroWithNextStop && "main-display-panel--stage-zero",
        stopPressed && "main-display-panel--stop-pressed",
        monitorStyle,
    ].filter(Boolean).join(" ")

    return (
        <div ref={screenTarget} className={panelClassName} data-display-stage={activeDisplayStage}>
            {!isFirstStop && (
                <div className="main-display-panel__next-stop">
                    <div className="main-display-panel__next-stop-zh">
                        下一站{stopPressed && "停於"}
                    </div>
                    <div className="main-display-panel__next-stop-en">
                        Next {stopPressed ? "Stopping at" : "Stop"}
                    </div>
                </div>
            )}

            <div className="main-display-panel__heading">
                <RouteDisplayHeading onStageChange={handleHeadingStageChange} isWide={isWide} />
            </div>

            <div className="main-display-panel__progress">
                {isLoading ? <LoadingSpinner /> : stopCount > 0 && (
                    <div className="main-display-panel__progress-content">
                        {activeDisplayStage === 2 ? (
                            <CompactStopProgress
                                stops={stops}
                                currentStopIndex={currentStopIndex}
                                isWide={isWide}
                            />
                        ) : (
                            <div
                                ref={progressDisplayRef}
                                className={`stop-progress-display${isShortFullStopRoute ? " stop-progress-display--short" : ""}${isMultiSectionFullStopRoute ? " stop-progress-display--multi-section" : ""}${isDenseFullStopPage ? " stop-progress-display--dense" : ""}`}
                            >
                                <div
                                    className="stop-progress-row"
                                    style={{ '--stop-progress-width-ratio': progressRowWidthRatio }}
                                    role="list"
                                    aria-label="Route stops"
                                >
                                    {Array.from({ length: leadingCount }, (_, index) => (
                                        <FullStopProgress
                                            key={`previous-${index}`}
                                            continuation="previous"
                                            stopIndex={windowStart - 1}
                                            currentStopIndex={currentStopIndex}
                                            isWide={isWide}
                                        />
                                    ))}
                                    {visibleStops.map((stop, index) => (
                                        <FullStopProgress
                                            key={`${routeKey}-${windowStart + index}`}
                                            stop={stop}
                                            stopIndex={windowStart + index}
                                            currentStopIndex={currentStopIndex}
                                            stopCount={stopCount}
                                            isWide={isWide}
                                            language={displayLanguage}
                                        />
                                    ))}
                                    {Array.from({ length: trailingCount }, (_, index) => (
                                        <FullStopProgress
                                            key={`next-${index}`}
                                            continuation="next"
                                            stopIndex={windowEnd}
                                            currentStopIndex={currentStopIndex}
                                            isWide={isWide}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {!isWide && (
                <>
                    <div className="main-display-panel__divider" />
                    <MainStopNameDisplay
                        stop={activeMainStop}
                        syncKey={stopSyncKey}
                        isFirstStop={isFirstStop}
                        showHandrailNotice={showHandrailNotice}
                        showMindDoorNotice={showMindDoorNotice}
                    />
                </>
            )}

            <div className="main-display-panel__driver-info">
                <span>
                    {driverInfo?.nameZh}車長正為您服務 &nbsp; Bus Captain&nbsp;
                    <span className="main-display-panel__driver-name-en">
                        {driverInfo?.nameEn}
                    </span>
                    &nbsp;is serving you &nbsp;&nbsp;員工編號 &nbsp;Emp. No.: {driverInfo?.staffNo}
                </span>
            </div>
        </div>
    )
})
