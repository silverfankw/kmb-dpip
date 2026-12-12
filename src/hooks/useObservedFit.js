import { useEffect, useRef } from 'react'

/**
 * Observes one or more DOM elements via ResizeObserver and re-runs `onFit`
 * coalesced to at most once per animation frame, plus once after web fonts load.
 */
export const useObservedFit = (getTargets, onFit, enabled = true) => {
    const onFitRef = useRef(onFit)
    onFitRef.current = onFit
    const getTargetsRef = useRef(getTargets)
    getTargetsRef.current = getTargets

    useEffect(() => {
        if (!enabled) return
        const rawTargets = getTargetsRef.current()
        const targets = (Array.isArray(rawTargets) ? rawTargets : [rawTargets]).filter(Boolean)
        if (!targets.length) return

        let disposed = false
        let pendingFrame = null
        const scheduleFit = () => {
            if (disposed || pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                if (!disposed) onFitRef.current()
            })
        }

        const observer = new ResizeObserver(scheduleFit)
        for (const target of targets) {
            observer.observe(target)
        }
        if (document.fonts?.status !== 'loaded') {
            document.fonts?.ready?.then(scheduleFit)
        }
        return () => {
            disposed = true
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
        }
    }, [enabled])
}
