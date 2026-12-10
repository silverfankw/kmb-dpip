import { memo, useEffect, useRef, useState } from 'react'

export default memo(function ResizableMonitorShell({ children, className, monitorId, label, resetLabel, enabled = true, aspectRatio = 5 / 3, startAtMaximum = false }) {
    const storageKey = `kmb-monitor-width-${monitorId}`
    const [width, setWidth] = useState(() => {
        try {
            const stored = localStorage.getItem(storageKey)
            if (stored === null) return null
            const value = Number(stored)
            if (!Number.isFinite(value) || value <= 0) throw new Error('Invalid saved monitor width')
            return value
        } catch (error) {
            console.error('Unable to restore monitor size:', error)
            return null
        }
    })
    const shellRef = useRef(null)
    const dragRef = useRef(null)
    const dragFrameRef = useRef(null)
    const [bounds, setBounds] = useState({ min: 800, max: 1200 })

    useEffect(() => () => {
        if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current)
    }, [])

    useEffect(() => {
        const shell = shellRef.current
        const minMarker = shell?.querySelector('.monitor-resize__minimum')
        const maxMarker = shell?.querySelector('.monitor-resize__maximum')
        if (!minMarker || !maxMarker) return

        let frameId = null
        const updateBounds = () => {
            const min = minMarker.getBoundingClientRect().width
            const max = maxMarker.getBoundingClientRect().width
            setBounds(prev => (prev.min === min && prev.max === max ? prev : { min, max }))
        }
        const scheduleUpdate = () => {
            if (frameId !== null) return
            frameId = requestAnimationFrame(() => {
                frameId = null
                updateBounds()
            })
        }

        updateBounds()
        const observer = new ResizeObserver(scheduleUpdate)
        observer.observe(minMarker)
        observer.observe(maxMarker)
        return () => {
            observer.disconnect()
            if (frameId !== null) cancelAnimationFrame(frameId)
        }
    }, [])

    const saveWidth = value => {
        try {
            localStorage.setItem(storageKey, String(value))
        } catch (error) {
            console.error('Unable to save monitor size:', error)
        }
    }
    const resetWidth = () => {
        setWidth(null)
        try {
            localStorage.removeItem(storageKey)
        } catch (error) {
            console.error('Unable to reset monitor size:', error)
        }
    }
    const clamp = value => Math.min(bounds.max, Math.max(bounds.min, value))
    const currentWidth = clamp(width ?? (startAtMaximum ? bounds.max : bounds.min))
    const heightToWidth = 1 / aspectRatio
    const finishDrag = event => {
        if (!dragRef.current) return
        if (dragFrameRef.current !== null) {
            cancelAnimationFrame(dragFrameRef.current)
            dragFrameRef.current = null
        }
        const value = clamp(dragRef.current.width)
        dragRef.current = null
        setWidth(value)
        saveWidth(value)
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId)
        }
    }

    return (
        <div ref={shellRef} className={`${className} monitor-resize${enabled ? ' monitor-resize--enabled' : ''}`}
            style={{
                '--monitor-width': width === null ? undefined : `${width}px`,
                '--monitor-default-width': startAtMaximum ? 'var(--monitor-max-width)' : 'var(--monitor-min-width)',
            }}>
            <span className="monitor-resize__minimum" aria-hidden="true" />
            <span className="monitor-resize__maximum" aria-hidden="true" />
            {children}
            {enabled && bounds.max > bounds.min && (
                <button type="button" className="monitor-resize__handle" role="slider"
                    title={resetLabel}
                    aria-label={label} aria-valuemin={Math.round(bounds.min)} aria-valuemax={Math.round(bounds.max)}
                    aria-valuenow={Math.round(currentWidth)} aria-valuetext={`${Math.round(currentWidth)} × ${Math.round(currentWidth * heightToWidth)}`}
                    onDoubleClick={event => {
                        event.preventDefault()
                        event.stopPropagation()
                        resetWidth()
                    }}
                    onPointerDown={event => {
                        if (event.button !== 0) return
                        event.preventDefault()
                        event.stopPropagation()
                        event.currentTarget.setPointerCapture(event.pointerId)
                        dragRef.current = {
                            x: event.clientX, y: event.clientY,
                            startWidth: currentWidth, width: currentWidth,
                        }
                    }}
                    onPointerMove={event => {
                        const drag = dragRef.current
                        if (!drag) return
                        const dx = event.clientX - drag.x
                        const dy = event.clientY - drag.y
                        const value = clamp(drag.startWidth + (dx + dy * heightToWidth) / (1 + heightToWidth ** 2))
                        drag.width = value
                        shellRef.current?.style.setProperty('--monitor-width', `${value}px`)
                        if (dragFrameRef.current === null) {
                            dragFrameRef.current = requestAnimationFrame(() => {
                                dragFrameRef.current = null
                                if (dragRef.current) setWidth(dragRef.current.width)
                            })
                        }
                    }}
                    onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
                    onKeyDown={event => {
                        const changes = { ArrowLeft: -20, ArrowDown: -20, ArrowRight: 20, ArrowUp: 20 }
                        if (!(event.key in changes) && event.key !== 'Home' && event.key !== 'End') return
                        event.preventDefault()
                        event.stopPropagation()
                        const value = event.key === 'Home' ? bounds.min : event.key === 'End' ? bounds.max : clamp(currentWidth + changes[event.key])
                        setWidth(value)
                        saveWidth(value)
                    }} />
            )}
        </div>
    )
})
