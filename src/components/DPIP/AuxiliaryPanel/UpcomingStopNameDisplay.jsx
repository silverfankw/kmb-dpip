import { memo, useLayoutEffect, useRef, useState } from 'react'
import { getUpcomingStopNameStyle } from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/upcomingStopName.css'

export const UpcomingStopNameDisplay = memo(function UpcomingStopNameDisplay({ stopZh = "", stopEn = "", isSecondUpcomingStop = false }) {
    const englishContainerRef = useRef(null)
    const measurementRef = useRef(null)
    const [visibleEnglish, setVisibleEnglish] = useState(stopEn)

    useLayoutEffect(() => {
        const container = englishContainerRef.current
        const measurement = measurementRef.current
        const textNode = measurement?.firstChild
        if (!container || !measurement || !textNode) {
            setVisibleEnglish('')
            return
        }

        let cancelled = false
        const wordEnds = [...stopEn.matchAll(/\S+/g)].map(match => match.index + match[0].length)
        const range = document.createRange()
        range.setStart(textNode, 0)

        const measure = () => {
            if (cancelled) return
            const availableWidth = container.getBoundingClientRect().width
            if (!availableWidth) return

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
            setVisibleEnglish(start === wordEnds.length ? stopEn : stopEn.slice(0, lastWordEnd).trimEnd())
        }

        let pendingFrame = null
        const scheduleMeasure = () => {
            if (cancelled || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                measure()
            })
        }

        measure()
        const observer = new ResizeObserver(scheduleMeasure)
        observer.observe(container)
        observer.observe(measurement)
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleMeasure)
        }
        return () => {
            cancelled = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [stopEn])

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
                        style={getUpcomingStopNameStyle(stopZh, "zh")}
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