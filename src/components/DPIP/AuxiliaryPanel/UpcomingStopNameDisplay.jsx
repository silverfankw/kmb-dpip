import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useObservedFit } from '@hooks'
import { createFontFitCache } from '@utils'
import { getUpcomingStopNameStyle } from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/upcomingStopName.css'

const upcomingFitCache = createFontFitCache(400)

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
        const cached = upcomingFitCache.get(cacheKey)
        if (cached !== undefined) {
            setVisibleEnglish(cached)
            return
        }

        if (measurement.offsetWidth <= availableWidth) {
            upcomingFitCache.set(cacheKey, stopEn)
            setVisibleEnglish(stopEn)
            return
        }

        const scaleX = measurement.offsetWidth > 0
            ? measurement.getBoundingClientRect().width / measurement.offsetWidth
            : 1
        const scaledAvailableWidth = availableWidth * (Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1)

        const wordEnds = [...stopEn.matchAll(/\S+/g)].map(match => match.index + match[0].length)
        const range = document.createRange()
        range.setStart(textNode, 0)

        let start = 0
        let end = wordEnds.length
        while (start < end) {
            const middle = Math.floor((start + end) / 2)
            range.setEnd(textNode, wordEnds[middle])
            if (range.getBoundingClientRect().width <= scaledAvailableWidth) start = middle + 1
            else end = middle
        }
        // A single oversized first word is clipped, never condensed.
        const lastWordEnd = wordEnds[Math.max(0, start - 1)] ?? 0
        const result = start === wordEnds.length ? stopEn : stopEn.slice(0, lastWordEnd).trimEnd()
        upcomingFitCache.set(cacheKey, result)
        setVisibleEnglish(result)
    }, [stopEn])

    useLayoutEffect(() => {
        measure()
    }, [measure])

    useObservedFit(() => englishContainerRef.current, measure)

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