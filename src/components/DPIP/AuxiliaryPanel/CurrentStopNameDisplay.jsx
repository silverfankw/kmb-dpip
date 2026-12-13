import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useObservedFit } from '@hooks'
import { createFontFitCache } from '@utils'
import {
    CURRENT_STOP_ENGLISH_CONFIG,
    getCurrentStopEnglishMeasurementStyle,
    getNextSmallerWrappedFontSize,
    getStopNameStyle,
    resolveCurrentStopEnglishLayout,
} from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/currentStopName.css'

const currentStopWrapCache = createFontFitCache(300)

const DEFAULT_ENGLISH_LAYOUT = {
    cacheKey: '',
    willWrap: false,
    fontSize: CURRENT_STOP_ENGLISH_CONFIG.maxSingleLine,
}

export const CurrentStopNameDisplay = memo(function CurrentStopNameDisplay({ stopZh = "", stopEn = "" }) {
    const enWrapperRef = useRef(null)
    const enMeasureRef = useRef(null)
    const enTextRef = useRef(null)
    const [englishLayout, setEnglishLayout] = useState(DEFAULT_ENGLISH_LAYOUT)

    const zhStyle = useMemo(() => getStopNameStyle(stopZh, "zh"), [stopZh])
    const enMeasurementStyle = useMemo(
        () => getCurrentStopEnglishMeasurementStyle(stopEn),
        [stopEn]
    )
    const enStyle = useMemo(
        () => getStopNameStyle(stopEn, "en", englishLayout.willWrap, englishLayout.fontSize),
        [stopEn, englishLayout.willWrap, englishLayout.fontSize]
    )

    const setEnglishLayoutIfChanged = useCallback((nextLayout) => {
        setEnglishLayout((prev) =>
            prev.cacheKey === nextLayout.cacheKey &&
            prev.willWrap === nextLayout.willWrap &&
            prev.fontSize === nextLayout.fontSize
                ? prev
                : nextLayout
        )
    }, [])

    const measure = useCallback(() => {
        const wrapper = enWrapperRef.current
        const measurement = enMeasureRef.current
        if (!wrapper || !measurement) return

        const availableWidth = wrapper.clientWidth
        const availableHeight = wrapper.clientHeight
        if (availableWidth <= 0) return

        if (!stopEn) {
            setEnglishLayoutIfChanged(DEFAULT_ENGLISH_LAYOUT)
            return
        }

        const cacheKey = `${availableWidth}x${availableHeight}|${stopEn}`
        const cached = currentStopWrapCache.get(cacheKey)
        if (cached !== undefined) {
            setEnglishLayoutIfChanged({ cacheKey, ...cached })
            return
        }

        const resolved = resolveCurrentStopEnglishLayout(
            measurement.getBoundingClientRect().width,
            availableWidth
        )
        if (!resolved.willWrap) {
            currentStopWrapCache.set(cacheKey, resolved)
        }
        setEnglishLayoutIfChanged({ cacheKey, ...resolved })
    }, [stopEn, setEnglishLayoutIfChanged])

    useLayoutEffect(() => {
        measure()
    }, [measure])

    useLayoutEffect(() => {
        if (!englishLayout.willWrap || !stopEn) return

        const wrapper = enWrapperRef.current
        const textEl = enTextRef.current
        if (!wrapper || !textEl) return

        const availableWidth = wrapper.clientWidth
        const availableHeight = wrapper.clientHeight
        if (availableWidth <= 0 || availableHeight <= 0) return

        const cacheKey = `${availableWidth}x${availableHeight}|${stopEn}`
        if (englishLayout.cacheKey !== cacheKey) return

        const overflowsHeight = textEl.getBoundingClientRect().height > availableHeight + 1
        if (overflowsHeight) {
            const smallerFontSize = getNextSmallerWrappedFontSize(englishLayout.fontSize)
            if (smallerFontSize !== null) {
                setEnglishLayoutIfChanged({ cacheKey, willWrap: true, fontSize: smallerFontSize })
                return
            }
        }

        currentStopWrapCache.set(cacheKey, {
            willWrap: englishLayout.willWrap,
            fontSize: englishLayout.fontSize,
        })
    }, [englishLayout, stopEn, setEnglishLayoutIfChanged])

    useObservedFit(() => enWrapperRef.current, measure)

    const { willWrap } = englishLayout

    return (
        <div className="aux-current-stop">
            <div
                className="aux-current-stop__chinese"
                lang="zh-HK"
                style={zhStyle}
            >
                {stopZh}
            </div>
            <div
                ref={enWrapperRef}
                className={`aux-current-stop__english-wrapper${willWrap ? ' aux-current-stop__english-wrapper--wrapped' : ''}`}
                lang="en"
            >
                <span
                    ref={enMeasureRef}
                    aria-hidden="true"
                    className="aux-current-stop__english aux-current-stop__measurement"
                    style={enMeasurementStyle}
                >
                    {stopEn}
                </span>
                <span
                    ref={enTextRef}
                    className={`aux-current-stop__english${willWrap ? ' aux-current-stop__english--wrapped' : ''}`}
                    style={enStyle}
                >
                    {stopEn}
                </span>
            </div>
        </div>
    )
})