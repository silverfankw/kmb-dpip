import { memo, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
    getCurrentStopEnglishMeasurementStyle,
    getStopNameStyle,
    hasMaximumCurrentChineseFont,
} from './auxiliaryPanelConfig'
import '@styles/auxiliaryPanel/currentStopName.css'

export const CurrentStopNameDisplay = memo(function CurrentStopNameDisplay({ stopZh = "", stopEn = "" }) {
    const enWrapperRef = useRef(null)
    const enMeasureRef = useRef(null)
    const [willWrap, setWillWrap] = useState(false)
    const zhStyle = useMemo(() => getStopNameStyle(stopZh, "zh"), [stopZh])
    const enMeasurementStyle = useMemo(() => getCurrentStopEnglishMeasurementStyle(stopEn), [stopEn])
    const enStyle = useMemo(
        () => getStopNameStyle(stopEn, "en", willWrap, hasMaximumCurrentChineseFont(stopZh)),
        [stopEn, stopZh, willWrap]
    )

    useLayoutEffect(() => {
        const wrapper = enWrapperRef.current
        const measurement = enMeasureRef.current
        let disposed = false
        let pendingFrame = null
        const measure = () => {
            if (disposed) return
            const availableWidth = wrapper.getBoundingClientRect().width
            if (availableWidth > 0) {
                setWillWrap(measurement.getBoundingClientRect().width > availableWidth + 0.5)
            }
        }
        const scheduleMeasure = () => {
            if (disposed || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                measure()
            })
        }

        measure()
        // Measure at the original size to preserve wrapping thresholds independently of visible text.
        const observer = new ResizeObserver(scheduleMeasure)
        observer.observe(wrapper)
        observer.observe(measurement)
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleMeasure)
        }
        return () => {
            disposed = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [stopEn])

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