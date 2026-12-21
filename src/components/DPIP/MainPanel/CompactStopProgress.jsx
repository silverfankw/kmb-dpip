import { memo, useCallback, useLayoutEffect, useRef } from "react"
import { useObservedFit } from '@hooks'
import { flattenStopName } from '@utils'
import "@styles/shared/animation.css"
import "@styles/mainPanel/compactStopProgress.css"
import { getEnglishLines } from './mainPanelConfig'

const StopNames = memo(function StopNames({ stop, isCurrent = false, isWide = false }) {
    const namesRef = useRef(null)
    const stopZh = flattenStopName(stop?.zh, 'zh')
    const stopEn = flattenStopName(stop?.en, 'en')
    const englishLines = getEnglishLines(stopEn)
    const isMultilineEnglish = englishLines.length === 2

    const fit = useCallback(() => {
        const names = namesRef.current
        if (!names) return
        const isIn3dScene = Boolean(names.closest('.bus-tv-projector'))
        const availableWidth = isIn3dScene ? names.clientWidth : names.getBoundingClientRect().width
        if (!availableWidth) return

        const measurements = Array.from(names.children, line => {
            const text = line.firstElementChild
            const width = text.offsetWidth
            const scaleX = width ? Math.min(1, availableWidth / width) : 1
            const scaleY = line.lang === "en" ? (isMultilineEnglish ? 0.75 : Math.max(0.9, scaleX)) : 1
            return { text, transform: `scale(${scaleX}, ${scaleY})` }
        })

        for (const { text, transform } of measurements) {
            if (text.style.transform !== transform) text.style.transform = transform
        }
    }, [isMultilineEnglish])

    useLayoutEffect(() => {
        fit()
    }, [fit, stopZh, stopEn, isCurrent, isWide])

    useObservedFit(() => {
        const names = namesRef.current
        if (!names) return []
        return [names, ...Array.from(names.children, line => line.firstElementChild)]
    }, fit)

    return (
        <div
            className={`compact-stop-progress__names${isMultilineEnglish ? " compact-stop-progress__names--multiline" : ""}`}
            ref={namesRef}
        >
            <div className="compact-stop-progress__zh" lang="zh-Hant"><span>{stopZh}</span></div>
            <div className="compact-stop-progress__en" lang="en">
                <span>
                    {englishLines[0]}
                    {isMultilineEnglish && <><br />{englishLines[1]}</>}
                </span>
            </div>
        </div>
    )
})

export const CompactStopProgress = memo(function CompactStopProgress({ stops, currentStopIndex, progressBarRef, isWide = false }) {
    const segmentCount = isWide ? 5 : 3
    const visibleStops = stops.slice(currentStopIndex, currentStopIndex + segmentCount).filter(Boolean)
    const isLastStopVisible = currentStopIndex + segmentCount >= stops.length

    return <div className={`compact-stop-progress${isWide ? " compact-stop-progress--wide" : ""}`} ref={progressBarRef}>
        <div className="compact-stop-progress__row" role="list" aria-label="Current and upcoming stops">
            {visibleStops.map((stop, index) => (
                <div
                    className={`compact-stop-progress__stop${index === 0 ? " compact-stop-progress__stop--current" : ""}`}
                    role="listitem"
                    aria-current={index === 0 ? "step" : undefined}
                    key={index}
                >
                    <StopNames stop={stop} isCurrent={index === 0} isWide={isWide} />
                    <div className="compact-stop-progress__line" aria-hidden="true" />
                    {index === 0 && (
                        <div className="compact-stop-progress__arrows" aria-hidden="true">
                            <span className="animate-compact-arrow-first" />
                            <span className="animate-compact-arrow-second" />
                            <span className="animate-compact-arrow-third" />
                        </div>
                    )}
                    <svg className="compact-stop-progress__marker" viewBox="0 0 100 100" aria-hidden="true">
                        {index === 0 ? (
                            <>
                                <circle className="compact-stop-progress__ring-white" cx="50" cy="50" r="50" />
                                <circle className="compact-stop-progress__ring-red" cx="50" cy="50" r="44" />
                                <circle className="compact-stop-progress__centre" cx="50" cy="50" r="34" />
                                <path
                                    className="compact-stop-progress__shade"
                                    d="M82.84 41.2 A34 34 0 0 1 41.2 82.84 C63 78 78 63 82.84 41.2Z"
                                />
                            </>
                        ) : <circle cx="50" cy="50" r="49" />}
                    </svg>
                    {index === visibleStops.length - 1 && (
                        <div
                            className={`compact-stop-progress__terminal${isLastStopVisible ? " compact-stop-progress__terminal--end" : ""}`}
                            aria-hidden="true"
                        >
                            <span />
                            <span />
                            {!isLastStopVisible && <span />}
                        </div>
                    )}
                </div>
            ))}
        </div>
    </div>
})
