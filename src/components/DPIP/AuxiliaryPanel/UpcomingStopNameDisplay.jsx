import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getUpcomingStopNameStyle } from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/upcomingStopName.css'

const MAX_UPCOMING_FIT_CACHE_SIZE = 400
const upcomingFitCache = new Map()

const getCachedUpcomingFit = (key) => {
    if (typeof document !== 'undefined' && document.fonts?.status !== 'loaded') return undefined
    if (!upcomingFitCache.has(key)) return undefined
    const value = upcomingFitCache.get(key)
    upcomingFitCache.delete(key)
    upcomingFitCache.set(key, value)
    return value
}

const setCachedUpcomingFit = (key, value) => {
    if (typeof document !== 'undefined' && document.fonts?.status !== 'loaded') return
    if (upcomingFitCache.has(key)) {
        upcomingFitCache.delete(key)
    } else if (upcomingFitCache.size >= MAX_UPCOMING_FIT_CACHE_SIZE) {
        upcomingFitCache.delete(upcomingFitCache.keys().next().value)
    }
    upcomingFitCache.set(key, value)
}

export const UpcomingStopNameDisplay = memo(function UpcomingStopNameDisplay({ stopZh = "", stopEn = "", isSecondUpcomingStop = false }) {
    const englishContainerRef = useRef(null)
    const measurementRef = useRef(null)
    const [visibleEnglish, setVisibleEnglish] = useState(stopEn)
    const zhStyle = useMemo(() => getUpcomingStopNameStyle(stopZh, "zh"), [stopZh])

    const measure = useCallback(() => {
        const container = englishContainerRef.current
        const measurement = measurementRef.current
        const textNode = measurement?.firstChild
        if (!container || !measurement || !textNode || !stopEn) {
            setVisibleEnglish('')
            return
        }

        const availableWidth = container.clientWidth
        if (!availableWidth) return

        const cacheKey = `${availableWidth}|${stopEn}`
        const cached = getCachedUpcomingFit(cacheKey)
        if (cached !== undefined) {
            setVisibleEnglish(cached)
            return
        }

        if (measurement.getBoundingClientRect().width <= availableWidth) {
            setCachedUpcomingFit(cacheKey, stopEn)
            setVisibleEnglish(stopEn)
            return
        }

        const wordEnds = [...stopEn.matchAll(/\S+/g)].map(match => match.index + match[0].length)
        const range = document.createRange()
        range.setStart(textNode, 0)

        let start = 0
        let end = wordEnds.length
        while (start < end) {
            const middle = Math.floor((start + end) / 2)
            range.setEnd(textNode, wordEnds[middle])
            if (range.getBoundingClientRect().width <= availableWidth) start = middle + 1
            else end = middle
        }
        // A single oversized first word is clipped, never condensed.
        const lastWordEnd = wordEnds[Math.max(0, start - 1)] ?? 0
        const result = start === wordEnds.length ? stopEn : stopEn.slice(0, lastWordEnd).trimEnd()
        setCachedUpcomingFit(cacheKey, result)
        setVisibleEnglish(result)
    }, [stopEn])

    const measureRef = useRef(measure)
    measureRef.current = measure

    useLayoutEffect(() => {
        measure()
    }, [measure])

    useEffect(() => {
        const container = englishContainerRef.current
        if (!container) return

        let cancelled = false
        let pendingFrame = null
        const scheduleMeasure = () => {
            if (cancelled || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                if (!cancelled) measureRef.current()
            })
        }

        const observer = new ResizeObserver(scheduleMeasure)
        observer.observe(container)
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleMeasure)
        }
        return () => {
            cancelled = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [])

    return (
        <>
            <div className={`aux-upcoming-stop__divider${isSecondUpcomingStop ? ' aux-upcoming-stop__divider--second' : ''}`}></div>

            <div className="aux-upcoming-stop__indicator-container">
                <div className="aux-upcoming-stop__indicator"></div>
            </div>

            <div className="aux-upcoming-stop">
                <div className="aux-upcoming-stop__content">
                    <div
                        className="aux-upcoming-stop__chinese"
                        style={zhStyle}
                    >
                        {stopZh}
                    </div>
                    <div
                        ref={englishContainerRef}
                        className="aux-upcoming-stop__english-container"
                    >
                        <span
                            ref={measurementRef}
                            aria-hidden="true"
                            className="aux-upcoming-stop__english aux-upcoming-stop__measurement"
                        >
                            {stopEn}
                        </span>
                        <span
                            className="aux-upcoming-stop__english"
                            title={stopEn}
                            aria-label={stopEn}
                        >
                            {visibleEnglish}
                        </span>
                    </div>
                </div>
            </div>
        </>
    )
})