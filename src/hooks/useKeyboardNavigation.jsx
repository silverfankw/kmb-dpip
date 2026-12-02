import { useEffect, useRef, useCallback } from "react"

export const useKeyboardNavigation = ({
    onPrev,
    onNext,
    onHome,
    onEnd,
    isUserSelectedRoute = true,
    debounceMs = 30,
    isDisabled = false,
}) => {

    const debounceRef = useRef(null)

    const callbacksRef = useRef({ onPrev, onNext, onHome, onEnd, isDisabled })
    callbacksRef.current = { onPrev, onNext, onHome, onEnd, isDisabled }

    const handleKeyboardControl = useCallback(
        (key) => {
            const { onPrev: prev, onNext: next, onHome: home, onEnd: end, isDisabled: disabled } = callbacksRef.current
            if (debounceRef.current || disabled) return

            switch (key) {
                case "ArrowLeft":
                    prev?.()
                    break
                case "ArrowRight":
                    next?.()
                    break
                case "Home":
                    home?.()
                    break
                case "End":
                    end?.()
                    break
                default:
                    return
            }

            debounceRef.current = setTimeout(() => {
                debounceRef.current = null
            }, debounceMs)
        },
        [debounceMs]
    )

    useEffect(() => {
        if (!isUserSelectedRoute) return
        const handleKeyDown = (e) => {
            if (e.target instanceof Element && e.target.closest(
                'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="combobox"]'
            )) return
            handleKeyboardControl(e.key)
        }
        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("keydown", handleKeyDown)
            if (debounceRef.current) {
                clearTimeout(debounceRef.current)
                debounceRef.current = null
            }
        }
    }, [handleKeyboardControl, isUserSelectedRoute])
}