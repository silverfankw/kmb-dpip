import { memo, useCallback, useEffect, useLayoutEffect, useRef } from "react"
import "@styles/shared/animation.css"
import "@styles/mainPanel/compactStopProgress.css"
import { getEnglishLines } from './mainPanelConfig'

const StopNames = memo(function StopNames({ stop, isCurrent = false, isWide = false }) {
    const namesRef = useRef(null)
    const englishLines = getEnglishLines(stop.en)
    const isMultilineEnglish = englishLines.length === 2

    const fit = useCallback(() => {
        const names = namesRef.current
        if (!names) return
        const availableWidth = names.getBoundingClientRect().width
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

    const fitRef = useRef(fit)
    fitRef.current = fit

    useLayoutEffect(() => {
        fit()
    }, [fit, stop.zh, stop.en, isCurrent, isWide])

    useEffect(() => {
        const names = namesRef.current
        if (!names) return

        let disposed = false
        let pendingFrame = null
        const scheduleFit = () => {
            if (disposed || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                if (!disposed) fitRef.current()
            })
        }

        const observer = new ResizeObserver(scheduleFit)
        observer.observe(names)
        for (const line of names.children) {
            if (line.firstElementChild) observer.observe(line.firstElementChild)
        }
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleFit)
        }
        return () => {
            disposed = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [])

    return (
        <div
            className={`compact-stop-progress__names${isMultilineEnglish ? " compact-stop-progress__names--multiline" : ""}`}
            ref={namesRef}
        >
            <div className="compact-stop-progress__zh" lang="zh-Hant"><span>{stop.zh}</span></div>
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
