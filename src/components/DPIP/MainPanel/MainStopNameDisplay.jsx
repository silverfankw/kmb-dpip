import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { HoldHandrailNotice, MindDoorNotice } from '@components/DPIP'
import { useObservedFit, usePageVisibility } from '@hooks'
import {
    createFontFitCache,
    getSharedStopCycleOrigin,
    getStopRawEn,
    getStopRawZh,
    resolveStopLanguagePhaseState,
} from '@utils'
import {
    STOP_NAME_ZH_SAFE_WIDTH_RATIO,
    STOP_NAME_EN_SAFE_SIZE_RATIO,
    STOP_NAME_EN_WRAPPED_LINE_HEIGHT_BUDGET,
    getStopNameZhBaseFontSize,
} from './mainPanelConfig'

const stopFitCache = createFontFitCache(300)

const computeCurrentPhaseState = (syncKey, zhRaw, enRaw) => {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const originMs = getSharedStopCycleOrigin(syncKey, nowMs)
    return resolveStopLanguagePhaseState(zhRaw, enRaw, Math.max(0, nowMs - originMs))
}

// Heading-only and progress-bar stage changes do not need to remeasure stop names.
export const MainStopNameDisplay = memo(function MainStopNameDisplay({
    stop, syncKey = '', isFirstStop, showHandrailNotice, showMindDoorNotice,
}) {
    const isPageVisible = usePageVisibility()
    const containerRef = useRef(null)
    const zhRef = useRef(null)
    const enRef = useRef(null)
    const zhRaw = getStopRawZh(stop)
    const enRaw = getStopRawEn(stop)
    const effectiveSyncKey = syncKey || `${zhRaw}\n${enRaw}`
    const Notice = isFirstStop ? null
        : showHandrailNotice ? HoldHandrailNotice
            : showMindDoorNotice ? MindDoorNotice : null

    const [phaseSnapshot, setPhaseSnapshot] = useState(() => ({
        key: effectiveSyncKey,
        state: computeCurrentPhaseState(effectiveSyncKey, zhRaw, enRaw),
    }))

    const activePhaseState = phaseSnapshot.key === effectiveSyncKey
        ? phaseSnapshot.state
        : computeCurrentPhaseState(effectiveSyncKey, zhRaw, enRaw)

    const activeLanguage = activePhaseState.language
    const zh = activeLanguage === 'zh' ? activePhaseState.phase.displayText : ''
    const zhHasLineWrap = activeLanguage === 'zh' && activePhaseState.phase.hasLineWrap
    const en = activeLanguage === 'en' ? activePhaseState.phase.displayText : ''
    const enHasLineWrap = activeLanguage === 'en' && activePhaseState.phase.hasLineWrap

    useEffect(() => {
        if (Notice || !isPageVisible || (!zhRaw && !enRaw)) return

        let disposed = false
        let timerId = null

        const syncAndSchedule = () => {
            if (disposed) return
            const nextState = computeCurrentPhaseState(effectiveSyncKey, zhRaw, enRaw)
            setPhaseSnapshot(prev => {
                if (
                    prev.key === effectiveSyncKey &&
                    prev.state.language === nextState.language &&
                    prev.state.phaseIndex === nextState.phaseIndex &&
                    prev.state.phase.displayText === nextState.phase.displayText
                ) {
                    return prev
                }
                return { key: effectiveSyncKey, state: nextState }
            })
            timerId = setTimeout(syncAndSchedule, Math.max(16, Math.ceil(nextState.msUntilNext)))
        }

        syncAndSchedule()
        return () => {
            disposed = true
            if (timerId !== null) clearTimeout(timerId)
        }
    }, [effectiveSyncKey, zhRaw, enRaw, Notice, isPageVisible])

    const fitChineseName = useCallback(() => {
        const container = containerRef.current
        const text = zhRef.current
        if (!container?.clientWidth || !text || text.style.display === "none") return

        const cacheKey = `zh|${container.clientWidth}x${container.clientHeight}|${zhHasLineWrap ? 1 : 0}|${zh || ''}`
        const cached = stopFitCache.get(cacheKey)
        if (cached !== undefined) {
            text.classList.toggle('main-display-panel__stop-name-zh--wrapped', cached.wrapped)
            if (text.style.fontSize !== cached.fontSize) text.style.fontSize = cached.fontSize
            if (text.style.transform !== cached.transform) text.style.transform = cached.transform
            return
        }

        text.classList.toggle('main-display-panel__stop-name-zh--wrapped', zhHasLineWrap)
        text.style.fontSize = ""
        text.style.transform = ""
        if (!text.scrollWidth) return

        const { paddingLeft, paddingRight, paddingTop, paddingBottom } = window.getComputedStyle(container)
        const availableWidth = Math.max(
            (container.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) * STOP_NAME_ZH_SAFE_WIDTH_RATIO,
            0
        )

        if (zhHasLineWrap && container.clientHeight > 0) {
            const availableHeight = Math.max(
                (container.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) * STOP_NAME_ZH_SAFE_WIDTH_RATIO,
                0
            )
            const currentFontSize = parseFloat(window.getComputedStyle(text).fontSize)
            const heightScale = text.offsetHeight > 0 ? Math.min(1, availableHeight / text.offsetHeight) : 1
            const fontSize = heightScale < 1 && currentFontSize > 0
                ? `${Math.floor(currentFontSize * heightScale * 10) / 10}px`
                : ""
            if (fontSize) text.style.fontSize = fontSize
            const widthScale = text.scrollWidth > 0 ? Math.min(1, availableWidth / text.scrollWidth) : 1
            const transform = `scaleX(${widthScale})`
            text.style.transform = transform
            stopFitCache.set(cacheKey, { wrapped: true, fontSize, transform })
            return
        }

        const transform = `scaleX(${Math.min(1, availableWidth / text.scrollWidth)})`
        text.style.transform = transform
        stopFitCache.set(cacheKey, { wrapped: false, fontSize: "", transform })
    }, [zh, zhHasLineWrap])

    const fitEnglishName = useCallback(() => {
        const container = containerRef.current
        const text = enRef.current
        if (!container?.clientWidth || !container.clientHeight || !text || text.style.display === "none") return

        const cacheKey = `en|${container.clientWidth}x${container.clientHeight}|${enHasLineWrap ? 1 : 0}|${en || ''}`
        const cached = stopFitCache.get(cacheKey)
        if (cached !== undefined) {
            if (cached.wrapped) {
                text.classList.add('main-display-panel__stop-name-en--wrapped')
                if (text.style.maxWidth !== cached.maxWidth) text.style.maxWidth = cached.maxWidth
            } else {
                text.classList.remove('main-display-panel__stop-name-en--wrapped')
                if (text.style.maxWidth !== "") text.style.maxWidth = ""
            }
            if (text.style.fontSize !== cached.fontSize) text.style.fontSize = cached.fontSize
            return
        }

        // Measure at the CSS size first, preserving wrapping for long names.
        text.style.fontSize = ""
        text.style.maxWidth = ""
        text.classList.remove('main-display-panel__stop-name-en--wrapped')
        const { paddingLeft, paddingRight, paddingTop, paddingBottom } = window.getComputedStyle(container)
        const textStyle = window.getComputedStyle(text)
        const availableWidth = (container.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) * STOP_NAME_EN_SAFE_SIZE_RATIO
        const availableHeight = (container.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) * STOP_NAME_EN_SAFE_SIZE_RATIO
        const width = text.scrollWidth
        const height = text.offsetHeight
        if (!width || !height || availableWidth <= 0 || availableHeight <= 0) return

        const initialLineHeight = parseFloat(textStyle.lineHeight)
        if (enHasLineWrap || height > initialLineHeight + 1) {
            const lineCount = Math.max(1, Math.round(height / initialLineHeight))
            const maxWidth = `${Math.floor(availableWidth)}px`
            text.classList.add('main-display-panel__stop-name-en--wrapped')
            text.style.maxWidth = maxWidth

            const wrappedStyle = window.getComputedStyle(text)
            const wrappedFontSize = parseFloat(wrappedStyle.fontSize)
            const wrappedLineHeightRatio = wrappedFontSize > 0
                ? parseFloat(wrappedStyle.lineHeight) / wrappedFontSize
                : 1.3

            let minSize = 0
            // Keep the wrapped font-size budget independent of the visible line spacing.
            let maxSize = availableHeight / (lineCount * STOP_NAME_EN_WRAPPED_LINE_HEIGHT_BUDGET)
            for (let iteration = 0; iteration < 10; iteration++) {
                const size = (minSize + maxSize) / 2
                text.style.fontSize = `${size}px`
                const boundsHeight = text.offsetHeight
                const lineHeight = size * wrappedLineHeightRatio
                if (text.scrollWidth <= availableWidth && boundsHeight <= availableHeight &&
                    boundsHeight <= lineHeight * lineCount + 1) {
                    minSize = size
                } else {
                    maxSize = size
                }
            }
            const fontSize = `${Math.floor(minSize * 0.99 * 10) / 10}px`
            text.style.fontSize = fontSize
            stopFitCache.set(cacheKey, { wrapped: true, maxWidth, fontSize })
            return
        }

        const scale = Math.min(availableWidth / width, availableHeight / height)
        const fontSize = scale > 0 && Math.abs(scale - 1) > 0.005 ? `${parseFloat(textStyle.fontSize) * scale}px` : ""
        if (fontSize) text.style.fontSize = fontSize
        stopFitCache.set(cacheKey, { wrapped: false, maxWidth: "", fontSize })
    }, [en, enHasLineWrap])

    const fitActiveName = useCallback(() => {
        if (activeLanguage === 'en') {
            fitEnglishName()
        } else {
            fitChineseName()
        }
    }, [activeLanguage, fitChineseName, fitEnglishName])

    useLayoutEffect(() => {
        if (!Notice) fitActiveName()
    }, [fitActiveName, Notice])

    useObservedFit(() => containerRef.current, fitActiveName, !Notice)

    return (
        <div ref={containerRef} className="main-display-panel__stop-name">
            {Notice ? (
                <Notice
                    zhNameOverrideStyle="main-display-panel__notice-zh"
                    enNameOverrideStyle="main-display-panel__notice-en"
                />
            ) : (
                <>
                    <span
                        ref={zhRef}
                        className="main-display-panel__stop-name-zh"
                        lang="zh-Hant"
                        style={{
                            "--stop-name-zh-font-size": `${getStopNameZhBaseFontSize(zh)}cqw`,
                            display: activeLanguage === 'zh' ? 'block' : 'none',
                            whiteSpace: zhHasLineWrap ? 'pre' : undefined,
                        }}
                    >
                        {zh}
                    </span>
                    <span
                        ref={enRef}
                        className="main-display-panel__stop-name-en"
                        lang="en"
                        style={{
                            display: activeLanguage === 'en' ? 'block' : 'none',
                            whiteSpace: enHasLineWrap ? 'pre' : undefined,
                        }}
                    >
                        {en}
                    </span>
                </>
            )}
        </div>
    )
})
