import '@styles/routeSearch/routeTypeFilterBar.css'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getAppTextConfig } from '@components/sharedComponentConfig'
import { groupRouteTypesByRow } from '@utils'

const SCROLL_STEP = 180

export const RouteTypeFilterBar = memo(function RouteTypeFilterBar({
    types = [],
    selectedTypes = [],
    onToggleType,
    language = 'zh',
    uiMode = 'night',
    preventFocusLoss = false,
    scrollable = false,
    className = '',
}) {
    const trackRef = useRef(null)
    const [scrollState, setScrollState] = useState({ canLeft: false, canRight: false })
    const appText = getAppTextConfig(language)
    const hasSelection = selectedTypes.length > 0
    const lastSelectedType = hasSelection ? selectedTypes[selectedTypes.length - 1] : null
    const groupedRows = useMemo(
        () => (scrollable ? [] : groupRouteTypesByRow(types)),
        [scrollable, types]
    )

    const updateScrollState = useCallback(() => {
        if (!scrollable) return
        const track = trackRef.current
        if (!track) return
        const canLeft = track.scrollLeft > 2
        const canRight = track.scrollLeft + track.clientWidth < track.scrollWidth - 2
        setScrollState(prev => (
            prev.canLeft === canLeft && prev.canRight === canRight
                ? prev
                : { canLeft, canRight }
        ))
    }, [scrollable])

    useEffect(() => {
        if (!scrollable) return
        const track = trackRef.current
        if (!track) return

        updateScrollState()

        const handleWheel = event => {
            if (track.scrollWidth <= track.clientWidth) return
            const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
            if (delta !== 0) {
                event.preventDefault()
                track.scrollLeft += delta
            }
        }

        track.addEventListener('wheel', handleWheel, { passive: false })
        let resizeObserver
        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(updateScrollState)
            resizeObserver.observe(track)
        }
        window.addEventListener('resize', updateScrollState)

        return () => {
            track.removeEventListener('wheel', handleWheel)
            resizeObserver?.disconnect()
            window.removeEventListener('resize', updateScrollState)
        }
    }, [scrollable, types, language, updateScrollState])

    useEffect(() => {
        if (!scrollable) return
        const track = trackRef.current
        if (!track) return
        const selector = lastSelectedType
            ? `[data-route-type="${lastSelectedType}"]`
            : '[data-route-type="ALL"]'
        const activeChip = track.querySelector(selector)
        if (activeChip && typeof activeChip.scrollIntoView === 'function') {
            activeChip.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
    }, [scrollable, lastSelectedType])

    if (!types.length) return null

    const handleMouseDown = event => {
        if (preventFocusLoss) {
            event.preventDefault()
        }
        event.stopPropagation()
    }

    const handleScrollBy = direction => {
        const track = trackRef.current
        if (!track) return
        track.scrollBy({ left: direction * SCROLL_STEP, behavior: 'smooth' })
    }

    const handleChipClick = (event, code) => {
        event.stopPropagation()
        onToggleType(code)
    }

    const renderAllChip = () => (
        <button
            type="button"
            data-route-type="ALL"
            className={`route-type-filter__chip${!hasSelection ? ' route-type-filter__chip--active' : ''}`}
            aria-pressed={!hasSelection}
            onMouseDown={handleMouseDown}
            onClick={event => handleChipClick(event, null)}
        >
            <span>{appText.routeTypeAll}</span>
        </button>
    )

    const renderTypeChip = typeItem => {
        const isSelected = selectedTypes.includes(typeItem.code)
        const label = language === 'en' ? typeItem.en : typeItem.zh
        return (
            <button
                key={typeItem.code}
                type="button"
                data-route-type={typeItem.code}
                className={`route-type-filter__chip${isSelected ? ' route-type-filter__chip--active' : ''}`}
                aria-pressed={isSelected}
                title={`${typeItem.code} · ${label}`}
                onMouseDown={handleMouseDown}
                onClick={event => handleChipClick(event, typeItem.code)}
            >
                <span
                    className="route-type-filter__dot"
                    aria-hidden="true"
                    style={{
                        backgroundColor: typeItem.dotColor,
                        ...(typeItem.dotRing && {
                            boxShadow: `0 0 0 1.5px ${typeItem.dotRing}`,
                        }),
                    }}
                />
                <span>{label}</span>
            </button>
        )
    }

    return (
        <div
            className={`route-type-filter${scrollable ? ' route-type-filter--scrollable' : ''}${className ? ` ${className}` : ''}`}
            data-theme={uiMode}
            role="group"
            aria-label={appText.routeTypeFilterLabel}
            onMouseDown={handleMouseDown}
            onClick={event => event.stopPropagation()}
        >
            {scrollable ? (
                <>
                    {scrollState.canLeft && (
                        <button
                            type="button"
                            className="route-type-filter__scroll-btn route-type-filter__scroll-btn--left"
                            aria-label={appText.scrollRouteTypesLeft}
                            tabIndex={-1}
                            onMouseDown={handleMouseDown}
                            onClick={event => {
                                event.stopPropagation()
                                handleScrollBy(-1)
                            }}
                        >
                            <ChevronLeft size={14} aria-hidden="true" />
                        </button>
                    )}
                    <div
                        ref={trackRef}
                        className="route-type-filter__track"
                        onScroll={updateScrollState}
                    >
                        {renderAllChip()}
                        {types.map(renderTypeChip)}
                    </div>
                    {scrollState.canRight && (
                        <button
                            type="button"
                            className="route-type-filter__scroll-btn route-type-filter__scroll-btn--right"
                            aria-label={appText.scrollRouteTypesRight}
                            tabIndex={-1}
                            onMouseDown={handleMouseDown}
                            onClick={event => {
                                event.stopPropagation()
                                handleScrollBy(1)
                            }}
                        >
                            <ChevronRight size={14} aria-hidden="true" />
                        </button>
                    )}
                </>
            ) : (
                <div className="route-type-filter__rows">
                    {groupedRows.map(bucket => (
                        <div key={bucket.row} className="route-type-filter__row">
                            {bucket.row === 1 && renderAllChip()}
                            {bucket.items.map(renderTypeChip)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
})
