import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { HoldHandrailNotice, MindDoorNotice } from '@components/DPIP'
import { useObservedFit, usePageVisibility } from '@hooks'
import { createFontFitCache } from '@utils'
import {
    STOP_NAME_ZH_SAFE_WIDTH_RATIO,
    STOP_NAME_EN_SAFE_SIZE_RATIO,
    STOP_NAME_EN_WRAPPED_LINE_HEIGHT_BUDGET,
    STOP_NAME_EN_STAGE_INTERVAL,
    getStopNameEnglishStages,
    getStopNameZhBaseFontSize,
} from './mainPanelConfig'

const stopFitCache = createFontFitCache(300)

// Heading-only stage changes do not need to remeasure stop names.
export const MainStopNameDisplay = memo(function MainStopNameDisplay({
    stop, isFirstStop, language = 'zh', showHandrailNotice, showMindDoorNotice,
}) {
    const isPageVisible = usePageVisibility()
    const containerRef = useRef(null)
    const zhRef = useRef(null)
    const enRef = useRef(null)
    const zh = stop?.zh
    const formattedEn = stop?.stop_name_wrap_en
    const enSource = formattedEn || stop?.en || ''
    const enStages = useMemo(
        () => formattedEn ? getStopNameEnglishStages(enSource) : [enSource],
        [formattedEn, enSource]
    )
    const [enStage, setEnStage] = useState({ stop, source: enSource, index: 0 })
    const en = enStages[enStage.stop === stop && enStage.source === enSource ? enStage.index : 0]
    const Notice = isFirstStop ? null
        : showHandrailNotice ? HoldHandrailNotice
            : showMindDoorNotice ? MindDoorNotice : null

    useEffect(() => {
        if (language !== 'en' || Notice || enStages.length < 2 || !isPageVisible) return

        const timer = setInterval(() => {
            setEnStage(current => ({
                stop,
                source: enSource,
                index: ((current.stop === stop && current.source === enSource ? current.index : 0) + 1) % enStages.length,
            }))
        }, STOP_NAME_EN_STAGE_INTERVAL)
        return () => clearInterval(timer)
    }, [stop, enSource, enStages, language, Notice, isPageVisible])

    const fitChineseName = useCallback(() => {
        const container = containerRef.current
        const text = zhRef.current
        if (!container?.clientWidth || !text || text.style.display === "none") return

        const cacheKey = `zh|${container.clientWidth}|${zh || ''}`
        const cachedTransform = stopFitCache.get(cacheKey)
        if (cachedTransform !== undefined) {
            if (text.style.transform !== cachedTransform) text.style.transform = cachedTransform
            return
        }

        if (!text.scrollWidth) return
        const { paddingLeft, paddingRight } = window.getComputedStyle(container)
        const availableWidth = Math.max(
            (container.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) * STOP_NAME_ZH_SAFE_WIDTH_RATIO,
            0
        )
        const transform = `scaleX(${Math.min(1, availableWidth / text.scrollWidth)})`
        if (text.style.transform !== transform) text.style.transform = transform
        stopFitCache.set(cacheKey, transform)
    }, [zh])

    const fitEnglishName = useCallback(() => {
        const container = containerRef.current
        const text = enRef.current
        if (!container?.clientWidth || !container.clientHeight || !text || text.style.display === "none") return

        const cacheKey = `en|${container.clientWidth}x${container.clientHeight}|${formattedEn ? 1 : 0}|${en || ''}`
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
        const height = text.getBoundingClientRect().height
        if (!width || !height || availableWidth <= 0 || availableHeight <= 0) return

        const initialLineHeight = parseFloat(textStyle.lineHeight)
        if (height > initialLineHeight + 1) {
            const lineCount = Math.round(height / initialLineHeight)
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
                const bounds = text.getBoundingClientRect()
                const lineHeight = size * wrappedLineHeightRatio
                if (text.scrollWidth <= availableWidth && bounds.height <= availableHeight &&
                    bounds.height <= lineHeight * lineCount + 1) {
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
        const fontSize = scale > 1 ? `${parseFloat(textStyle.fontSize) * scale}px` : ""
        if (fontSize) text.style.fontSize = fontSize
        stopFitCache.set(cacheKey, { wrapped: false, maxWidth: "", fontSize })
    }, [en, formattedEn])

    const fitActiveName = useCallback(() => {
        if (language === 'en') {
            fitEnglishName()
        } else {
            fitChineseName()
        }
    }, [language, fitChineseName, fitEnglishName])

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
                            display: language === 'zh' ? 'block' : 'none',
                        }}
                    >
                        {zh}
                    </span>
                    <span
                        ref={enRef}
                        className="main-display-panel__stop-name-en"
                        lang="en"
                        style={{
                            display: language === 'en' ? 'block' : 'none',
                            whiteSpace: formattedEn ? 'pre' : undefined,
                        }}
                    >
                        {en}
                    </span>
                </>
            )}
        </div>
    )
})
