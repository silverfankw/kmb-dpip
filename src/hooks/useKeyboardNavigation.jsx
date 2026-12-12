import { useEffect, useRef, useCallback } from "react"

export const useKeyboardNavigation = ({
    onPrev,
    onNext,
    onHome,
    onEnd,
    isUserSelectedRoute = true,
    debounceMs = 0,
    isDisabled = false,
}) => {
    const rafRef = useRef(null)
    const pendingKeyRef = useRef(null)
    const lastExecutedAtRef = useRef(0)

    const callbacksRef = useRef({ onPrev, onNext, onHome, onEnd, isDisabled, debounceMs })
    callbacksRef.current = { onPrev, onNext, onHome, onEnd, isDisabled, debounceMs }

    const executeKey = useCallback((key) => {
        const { onPrev: prev, onNext: next, onHome: home, onEnd: end, isDisabled: disabled } = callbacksRef.current
        if (disabled) return false

        switch (key) {
            case "ArrowLeft":
                prev?.()
                return true
            case "ArrowRight":
                next?.()
                return true
            case "Home":
                home?.()
                return true
            case "End":
                end?.()
                return true
            default:
                return false
        }
    }, [])

    const handleKeyboardControl = useCallback(
        (key, isRepeat = false) => {
            const { isDisabled: disabled, debounceMs: minInterval } = callbacksRef.current
            if (disabled) return
            if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "Home" && key !== "End") return

            const now = typeof performance !== "undefined" ? performance.now() : Date.now()
            if (!isRepeat) {
                if (rafRef.current !== null) {
                    cancelAnimationFrame(rafRef.current)
                    rafRef.current = null
                    pendingKeyRef.current = null
                }
                if (executeKey(key)) {
                    lastExecutedAtRef.current = now
                }
                return
            }

            if (minInterval <= 0) {
                // Coalesce held key-repeat events to at most one dispatch per animation frame.
                pendingKeyRef.current = key
                if (rafRef.current === null) {
                    rafRef.current = requestAnimationFrame(() => {
                        rafRef.current = null
                        const nextKey = pendingKeyRef.current
                        pendingKeyRef.current = null
                        if (nextKey) {
                            lastExecutedAtRef.current = typeof performance !== "undefined" ? performance.now() : Date.now()
                            executeKey(nextKey)
                        }
                    })
                }
                return
            }

            if (now - lastExecutedAtRef.current >= minInterval) {
                if (executeKey(key)) {
                    lastExecutedAtRef.current = now
                }
            }
        },
        [executeKey]
    )

    useEffect(() => {
        if (!isUserSelectedRoute) return
        const handleKeyDown = (e) => {
            if (e.target instanceof Element && e.target.closest(
                'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="combobox"]'
            )) return
            handleKeyboardControl(e.key, e.repeat)
        }
        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("keydown", handleKeyDown)
            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current)
                rafRef.current = null
                pendingKeyRef.current = null
            }
        }
    }, [handleKeyboardControl, isUserSelectedRoute])
}