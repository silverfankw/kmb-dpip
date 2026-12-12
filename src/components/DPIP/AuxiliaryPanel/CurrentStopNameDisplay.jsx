import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
    getCurrentStopEnglishMeasurementStyle,
    getStopNameStyle,
    hasMaximumCurrentChineseFont,
} from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/currentStopName.css'

const MAX_WRAP_CACHE_SIZE = 300
const currentStopWrapCache = new Map()

const getCachedWrap = (key) => {
    if (typeof document !== 'undefined' && document.fonts?.status !== 'loaded') return undefined
    if (!currentStopWrapCache.has(key)) return undefined
    const value = currentStopWrapCache.get(key)
    currentStopWrapCache.delete(key)
    currentStopWrapCache.set(key, value)
    return value
}

const setCachedWrap = (key, value) => {
    if (typeof document !== 'undefined' && document.fonts?.status !== 'loaded') return
    if (currentStopWrapCache.has(key)) {
        currentStopWrapCache.delete(key)
    } else if (currentStopWrapCache.size >= MAX_WRAP_CACHE_SIZE) {
        currentStopWrapCache.delete(currentStopWrapCache.keys().next().value)
    }
    currentStopWrapCache.set(key, value)
}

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
        const cached = getCachedWrap(cacheKey)
        if (cached !== undefined) {
            setWillWrap(cached)
            return
        }

        const nextWillWrap = measurement.getBoundingClientRect().width > availableWidth + 0.5
        setCachedWrap(cacheKey, nextWillWrap)
        setWillWrap(nextWillWrap)
    }, [stopEn, isCompact])

    const measureRef = useRef(measure)
    measureRef.current = measure

    useLayoutEffect(() => {
        measure()
    }, [measure])

    useEffect(() => {
        const wrapper = enWrapperRef.current
        const measurement = enMeasureRef.current
        if (!wrapper || !measurement) return

        let disposed = false
        let pendingFrame = null
        const scheduleMeasure = () => {
            if (disposed || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                if (!disposed) measureRef.current()
            })
        }

        // Measure at the original size to preserve wrapping thresholds independently of visible text.
        const observer = new ResizeObserver(scheduleMeasure)
        observer.observe(wrapper)
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleMeasure)
        }
        return () => {
            disposed = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [])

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