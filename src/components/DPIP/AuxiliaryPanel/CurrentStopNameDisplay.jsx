import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useObservedFit } from '@hooks'
import { createFontFitCache } from '@utils'
import {
    getCurrentStopEnglishMeasurementStyle,
    getStopNameStyle,
    hasMaximumCurrentChineseFont,
} from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/currentStopName.css'

const currentStopWrapCache = createFontFitCache(300)

export const CurrentStopNameDisplay = memo(function CurrentStopNameDisplay({ stopZh = "", stopEn = "" }) {
    const enWrapperRef = useRef(null)
    const enMeasureRef = useRef(null)
    const [willWrap, setWillWrap] = useState(false)
    const isCompact = useMemo(() => hasMaximumCurrentChineseFont(stopZh), [stopZh])
    const zhStyle = useMemo(() => getStopNameStyle(stopZh, "zh"), [stopZh])
    const enMeasurementStyle = useMemo(
        () => getCurrentStopEnglishMeasurementStyle(stopEn, isCompact),
        [stopEn, isCompact]
    )
    const enStyle = useMemo(
        () => getStopNameStyle(stopEn, "en", willWrap, isCompact),
        [stopEn, isCompact, willWrap]
    )

    const measure = useCallback(() => {
        const wrapper = enWrapperRef.current
        const measurement = enMeasureRef.current
        if (!wrapper || !measurement) return

        const availableWidth = wrapper.clientWidth
        if (availableWidth <= 0) return

        const cacheKey = `${availableWidth}|${isCompact ? 1 : 0}|${stopEn}`
        const cached = currentStopWrapCache.get(cacheKey)
        if (cached !== undefined) {
            setWillWrap(cached)
            return
        }

        const nextWillWrap = measurement.getBoundingClientRect().width > availableWidth + 0.5
        currentStopWrapCache.set(cacheKey, nextWillWrap)
        setWillWrap(nextWillWrap)
    }, [stopEn, isCompact])

    useLayoutEffect(() => {
        measure()
    }, [measure])

    useObservedFit(() => enWrapperRef.current, measure)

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
                    className={`aux-current-stop__english${willWrap ? ' aux-current-stop__english--wrapped' : ''}`}
                    style={enStyle}
                >
                    {stopEn}
                </span>
            </div>
        </div>
    )
})