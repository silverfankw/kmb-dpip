import '@styles/customRoute/customRoutePage.css'
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { shallowEqual, useDispatch, useSelector } from 'react-redux'
import Select, { components } from 'react-select'
import { Badge, Button, IconButton } from '@radix-ui/themes'
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    MapPin,
    Pencil,
    Play,
    Plus,
    RotateCcw,
    Search,
    Trash2,
} from 'lucide-react'
import { useRouteTypeStyle } from '@hooks/useRouteTypeStyle'
import { useWindowSize } from '@hooks/useWindowSize'
import { deleteCustomRoute, upsertCustomRoute } from '@store/routeSlice'
import {
    MAX_CUSTOM_ROUTE_LENGTH,
    MIN_CUSTOM_ROUTE_STOPS,
    createCustomRoute,
    filterStops,
    getDirectionSeparator,
    hydrateStopCoordinates,
    normalizeCustomRouteNumber,
    validateCustomRouteNumber,
} from '@utils'
import { CustomRouteMap } from './CustomRouteMap'
import { getAppTextConfig, getCustomRouteConfig } from '../sharedComponentConfig'
import { SELECT_THEME, createRouteSelectStyles } from '../DPIP/ControlPanel/routeQueryStyles'

const OPTION_HEIGHT = 56
const MENU_MAX_HEIGHT = 300
const MENU_OVERSCAN = 6

const createStopRow = (stop = null) => ({
    rowId: `stop-row-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    stop,
})

const VirtualizedMenuList = (props) => {
    const { children, maxHeight = MENU_MAX_HEIGHT, innerRef } = props
    const listRef = useRef(null)
    const [scrollTop, setScrollTop] = useState(0)

    const items = Array.isArray(children) ? children : null
    const itemCount = items?.length ?? 0

    useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = 0
        }
        setScrollTop(0)
    }, [itemCount])

    const assignRef = useCallback((node) => {
        listRef.current = node
        if (typeof innerRef === 'function') {
            innerRef(node)
        } else if (innerRef && typeof innerRef === 'object') {
            innerRef.current = node
        }
    }, [innerRef])

    if (!items || itemCount === 0) {
        return <components.MenuList {...props}>{children}</components.MenuList>
    }

    const viewportHeight = Math.min(maxHeight, itemCount * OPTION_HEIGHT)
    const visibleCount = Math.ceil(viewportHeight / OPTION_HEIGHT)
    const startIndex = Math.max(0, Math.floor(scrollTop / OPTION_HEIGHT) - MENU_OVERSCAN)
    const endIndex = Math.min(itemCount, startIndex + visibleCount + MENU_OVERSCAN * 2)
    const visibleItems = items.slice(startIndex, endIndex)

    return (
        <div
            ref={assignRef}
            className="custom-route-stop-menu-list"
            style={{
                maxHeight: `${maxHeight}px`,
                height: `${viewportHeight}px`,
                overflowY: 'auto',
                overflowX: 'hidden',
                padding: '4px',
                boxSizing: 'border-box',
            }}
            onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
        >
            <div style={{ height: `${itemCount * OPTION_HEIGHT}px`, position: 'relative' }}>
                <div style={{ transform: `translateY(${startIndex * OPTION_HEIGHT}px)` }}>
                    {visibleItems}
                </div>
            </div>
        </div>
    )
}

const getStopBoundLabel = (stop, directionLabels, language = 'zh') => {
    const directionLabel = directionLabels?.[stop?.directionCode]
    if (directionLabel) return directionLabel
    const boundHint = language === 'en' ? stop?.boundHintEn : stop?.boundHintZh
    if (!boundHint) return null
    return language === 'en' ? `to ${boundHint}` : `往${boundHint}`
}

const StopOption = (props) => {
    const { data, selectProps } = props
    const directionLabel = getStopBoundLabel(data, selectProps.directionLabels, selectProps.language)
    return (
        <components.Option {...props}>
            <div className="custom-route-page__stop-option">
                <span className="custom-route-page__stop-option-zh">{data.zh}</span>
                <span className="custom-route-page__stop-option-meta">
                    <span className="custom-route-page__stop-option-en">{data.en}</span>
                    {directionLabel && (
                        <span className="custom-route-page__stop-option-direction" title={directionLabel}>
                            {directionLabel}
                        </span>
                    )}
                    {data.routeHint && (
                        <span className="custom-route-page__stop-option-routes">{data.routeHint}</span>
                    )}
                </span>
            </div>
        </components.Option>
    )
}

const StopSingleValue = (props) => {
    const { data, selectProps } = props
    const directionLabel = getStopBoundLabel(data, selectProps.directionLabels, selectProps.language)
    return (
        <components.SingleValue {...props}>
            <div className="custom-route-page__stop-option">
                <span className="custom-route-page__stop-option-zh">{data.zh}</span>
                <span className="custom-route-page__stop-option-meta">
                    <span className="custom-route-page__stop-option-en">{data.en}</span>
                    {directionLabel && (
                        <span className="custom-route-page__stop-option-direction" title={directionLabel}>
                            {directionLabel}
                        </span>
                    )}
                    {data.routeHint && (
                        <span className="custom-route-page__stop-option-routes">{data.routeHint}</span>
                    )}
                </span>
            </div>
        </components.SingleValue>
    )
}

const StopControl = (props) => (
    <components.Control {...props}>
        <Search
            size={16}
            aria-hidden="true"
            style={{
                color: props.isFocused ? SELECT_THEME.focusedIcon : SELECT_THEME.icon,
                marginLeft: '10px',
                marginRight: '6px',
                flexShrink: 0,
            }}
        />
        {props.children}
    </components.Control>
)

const stopSelectComponents = {
    Control: StopControl,
    MenuList: VirtualizedMenuList,
    Option: StopOption,
    SingleValue: StopSingleValue,
    IndicatorSeparator: null,
}

const StopSelectDropdown = memo(function StopSelectDropdown({
    inputId,
    ariaLabel,
    stops,
    value,
    onChange,
    onBlurCollapse,
    autoFocus = false,
    placeholder,
    noOptionsText,
    loadingText,
    isLoading,
    selectStyles,
    menuPortalTarget,
    directionLabels,
    language,
}) {
    const [searchQuery, setSearchQuery] = useState('')
    const selectRef = useRef(null)

    useEffect(() => {
        if (!autoFocus) return
        const inputEl = selectRef.current?.inputRef
        if (inputEl && typeof inputEl.focus === 'function') {
            inputEl.focus({ preventScroll: true })
        } else {
            selectRef.current?.focus()
        }
    }, [autoFocus])

    const filteredStops = useMemo(
        () => filterStops(stops, searchQuery),
        [stops, searchQuery]
    )

    const handleInputChange = useCallback((nextValue, meta) => {
        if (meta.action === 'input-change') {
            setSearchQuery(nextValue)
        } else if (meta.action === 'menu-close' || meta.action === 'input-blur') {
            setSearchQuery('')
        }
    }, [])

    return (
        <Select
            ref={selectRef}
            inputId={inputId}
            instanceId={inputId}
            aria-label={ariaLabel}
            classNamePrefix="customStopSelect"
            components={stopSelectComponents}
            styles={selectStyles}
            directionLabels={directionLabels}
            language={language}
            menuPortalTarget={menuPortalTarget}
            menuPosition="fixed"
            maxMenuHeight={MENU_MAX_HEIGHT}
            options={filteredStops}
            value={value}
            getOptionValue={option => option.id}
            getOptionLabel={option => `${option.zh} ${option.en}`}
            filterOption={null}
            isClearable
            isSearchable
            isLoading={isLoading}
            isDisabled={isLoading && stops.length === 0}
            placeholder={isLoading && stops.length === 0 ? loadingText : placeholder}
            noOptionsMessage={() => noOptionsText}
            inputValue={searchQuery}
            onInputChange={handleInputChange}
            onBlur={() => {
                setSearchQuery('')
                onBlurCollapse?.()
            }}
            onChange={selected => {
                onChange(selected ?? null)
                setSearchQuery('')
            }}
        />
    )
})

export const CustomRoutePage = memo(function CustomRoutePage({
    operator = 'kmb',
    onBack,
    onApplyRoute,
}) {
    const dispatch = useDispatch()
    const { isMobile } = useWindowSize()
    const getRouteStyle = useRouteTypeStyle(operator)
    const routeNumberInputId = useId()
    const routeNumberRuleId = useId()
    const { language, uiMode } = useSelector(state => ({
        language: state.userPreference.language,
        uiMode: state.userPreference.uiMode,
    }), shallowEqual)
    const { stops, welcomeStops, customRoutes, isLoading } = useSelector(state => ({
        stops: state.route.stopsByOperator?.[operator] ?? [],
        welcomeStops: state.route.welcomeStops ?? {},
        customRoutes: state.route.customRoutes?.[operator] ?? [],
        isLoading: state.route.isLoading,
    }), shallowEqual)

    const text = getCustomRouteConfig(language)
    const appText = getAppTextConfig(language)
    const directionSeparator = getDirectionSeparator(language)

    const [editingCustomId, setEditingCustomId] = useState(null)
    const [editingRowId, setEditingRowId] = useState(null)
    const [focusedStopRowId, setFocusedStopRowId] = useState(null)
    const [focusTrigger, setFocusTrigger] = useState(0)
    const [routeNumberInput, setRouteNumberInput] = useState('')
    const [routeNumberTouched, setRouteNumberTouched] = useState(false)
    const [stopRows, setStopRows] = useState(() => [createStopRow()])
    const [submitAttempted, setSubmitAttempted] = useState(false)
    const stopListRef = useRef(null)
    const pendingScrollRowIdRef = useRef(null)

    // Reset form rows when switching bus operator so stop IDs always belong to active operator.
    useEffect(() => {
        setEditingCustomId(null)
        setEditingRowId(null)
        setFocusedStopRowId(null)
        setFocusTrigger(0)
        setRouteNumberInput('')
        setRouteNumberTouched(false)
        setStopRows([createStopRow()])
        setSubmitAttempted(false)
    }, [operator])

    useEffect(() => {
        const targetRowId = pendingScrollRowIdRef.current
        const listEl = stopListRef.current
        if (!targetRowId || !listEl) return
        pendingScrollRowIdRef.current = null
        listEl.scrollTo({ top: listEl.scrollHeight, behavior: 'smooth' })
    }, [stopRows])

    const routeValidation = useMemo(
        () => validateCustomRouteNumber(routeNumberInput),
        [routeNumberInput]
    )

    const selectedStops = useMemo(
        () => stopRows.map(row => row.stop).filter(Boolean),
        [stopRows]
    )

    const selectedStopEntries = useMemo(
        () => stopRows
            .map((row, index) => (row.stop ? { rowId: row.rowId, stop: row.stop, stopNumber: index + 1 } : null))
            .filter(Boolean),
        [stopRows]
    )

    const hasEnoughStops = selectedStops.length >= MIN_CUSTOM_ROUTE_STOPS
    const hasEmptyStopRows = stopRows.length > selectedStops.length
    const showRouteError = (routeNumberTouched || submitAttempted) && !routeValidation.valid
    const showStopsError = submitAttempted && !hasEnoughStops
    const canSubmit = routeValidation.valid && hasEnoughStops

    const selectStyles = useMemo(() => {
        const baseStyles = createRouteSelectStyles(isMobile, SELECT_THEME)
        return {
            ...baseStyles,
            control: (base, state) => ({
                ...baseStyles.control(base, state),
                minHeight: 46,
            }),
            option: (base, state) => ({
                ...baseStyles.option(base, state),
                height: `${OPTION_HEIGHT}px`,
                boxSizing: 'border-box',
                margin: 0,
                padding: '6px 10px',
                display: 'flex',
                alignItems: 'center',
            }),
        }
    }, [isMobile])

    const menuPortalTarget = typeof document !== 'undefined'
        ? (document.querySelector('.radix-themes') ?? document.body)
        : undefined

    const handleRouteNumberChange = (event) => {
        const cleaned = normalizeCustomRouteNumber(event.target.value).slice(0, MAX_CUSTOM_ROUTE_LENGTH)
        setRouteNumberInput(cleaned)
        if (!routeNumberTouched) setRouteNumberTouched(true)
    }

    const handleStopChange = useCallback((rowId, selectedStop) => {
        setStopRows(current => current.map(row =>
            row.rowId === rowId ? { ...row, stop: selectedStop } : row
        ))
        setEditingRowId(current => (current === rowId && selectedStop ? null : current))
        if (selectedStop) {
            setFocusedStopRowId(rowId)
        } else {
            setFocusedStopRowId(current => (current === rowId ? null : current))
        }
    }, [])

    const handleAddStopRow = useCallback(() => {
        const newRow = createStopRow()
        pendingScrollRowIdRef.current = newRow.rowId
        setEditingRowId(newRow.rowId)
        setStopRows(current => [...current, newRow])
    }, [])

    const handleRemoveStopRow = useCallback((rowId) => {
        setStopRows(current => {
            if (current.length <= 1) {
                return [createStopRow()]
            }
            return current.filter(row => row.rowId !== rowId)
        })
        setEditingRowId(current => (current === rowId ? null : current))
        setFocusedStopRowId(current => (current === rowId ? null : current))
    }, [])

    const handleMoveStopRow = useCallback((index, delta) => {
        setStopRows(current => {
            const targetIndex = index + delta
            if (targetIndex < 0 || targetIndex >= current.length) return current
            const next = [...current]
            const [moved] = next.splice(index, 1)
            next.splice(targetIndex, 0, moved)
            return next
        })
    }, [])

    const handleReset = useCallback(() => {
        setEditingCustomId(null)
        setEditingRowId(null)
        setFocusedStopRowId(null)
        setFocusTrigger(0)
        setRouteNumberInput('')
        setRouteNumberTouched(false)
        setStopRows([createStopRow()])
        setSubmitAttempted(false)
    }, [])

    const handleEditSavedRoute = useCallback((route) => {
        setEditingCustomId(route.customId)
        setEditingRowId(null)
        setFocusedStopRowId(null)
        setFocusTrigger(0)
        setRouteNumberInput(route.route)
        setRouteNumberTouched(true)
        setStopRows(route.stops.map(stop => createStopRow(hydrateStopCoordinates(stop, stops))))
        setSubmitAttempted(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }, [stops])

    const handleFocusStopOnMap = useCallback((rowId) => {
        setFocusedStopRowId(rowId)
        setFocusTrigger(count => count + 1)
    }, [])

    const handleMapMarkerSelect = useCallback((rowId) => {
        setFocusedStopRowId(rowId)
    }, [])

    const handleDeleteSavedRoute = useCallback((route) => {
        dispatch(deleteCustomRoute({ operator: route.operator, customId: route.customId }))
        if (editingCustomId === route.customId) {
            handleReset()
        }
    }, [dispatch, editingCustomId, handleReset])

    const handleSubmit = (event) => {
        event.preventDefault()
        setSubmitAttempted(true)
        setRouteNumberTouched(true)

        if (!routeValidation.valid || !hasEnoughStops) {
            return
        }

        const customRoute = createCustomRoute({
            operator,
            routeNumber: routeValidation.normalized,
            stops: selectedStops,
            welcomeStops,
            customId: editingCustomId ?? undefined,
        })

        dispatch(upsertCustomRoute(customRoute))
        onApplyRoute?.(customRoute)
    }

    const previewBadgeStyle = useMemo(() => ({
        ...getRouteStyle(routeValidation.normalized || '1'),
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '52px',
        padding: '4px 0',
        borderRadius: '6px',
        fontSize: isMobile ? '15px' : '17px',
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        flexShrink: 0,
    }), [getRouteStyle, isMobile, routeValidation.normalized])

    const firstSelectedStop = selectedStops[0] ?? null
    const lastSelectedStop = selectedStops[selectedStops.length - 1] ?? null
    const firstSelectedRowIndex = stopRows.findIndex(row => Boolean(row.stop))
    let lastSelectedRowIndex = -1
    for (let index = stopRows.length - 1; index >= 0; index -= 1) {
        if (stopRows[index].stop) {
            lastSelectedRowIndex = index
            break
        }
    }

    return (
        <section
            className="custom-route-page"
            data-theme={uiMode}
            data-company={operator}
            aria-labelledby="custom-route-page-title"
            onKeyDown={event => event.stopPropagation()}
        >
            <div className="custom-route-page__header">
                <Button
                    type="button"
                    variant="surface"
                    color="gray"
                    size="2"
                    className="custom-route-page__back-button"
                    onClick={onBack}
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    {text.backToSimulator}
                </Button>
                <div className="custom-route-page__title-group">
                    <div className="custom-route-page__title-row">
                        <h2 id="custom-route-page-title" className="custom-route-page__title">
                            {editingCustomId ? text.editTitle : text.title}
                        </h2>
                        <Badge size="2" variant="soft" color={operator === 'ctb' ? 'amber' : 'red'}>
                            {appText.companyNames[operator]}
                        </Badge>
                    </div>
                    <p className="custom-route-page__subtitle">{text.subtitle}</p>
                </div>
            </div>

            <div className="custom-route-page__workspace">
                <aside className="custom-route-page__panel custom-route-page__saved-panel" aria-label={text.savedRoutesTitle}>
                    <div className="custom-route-page__saved-header">
                        <h3 className="custom-route-page__section-title">{text.savedRoutesTitle}</h3>
                        <Badge size="1" variant="soft" color="gray">
                            {customRoutes.length}
                        </Badge>
                    </div>
                    {customRoutes.length === 0 ? (
                        <p className="custom-route-page__saved-empty">{text.savedRoutesEmpty}</p>
                    ) : (
                        <ul className="custom-route-page__saved-list">
                            {customRoutes.map(route => {
                                const origin = language === 'en' ? route.orig_en : route.orig_tc
                                const destination = language === 'en' ? route.dest_en : route.dest_tc
                                const isEditingThis = editingCustomId === route.customId
                                return (
                                    <li
                                        key={route.customId}
                                        className={`custom-route-page__saved-item${isEditingThis ? ' custom-route-page__saved-item--editing' : ''}`}
                                    >
                                        <div className="custom-route-page__saved-info">
                                            <span
                                                style={{
                                                    ...getRouteStyle(route.route),
                                                    width: 'auto',
                                                    minWidth: '58px',
                                                    padding: '3px 8px',
                                                    borderRadius: '4px',
                                                    fontSize: '14px',
                                                    whiteSpace: 'nowrap',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {route.route}
                                            </span>
                                            <div className="custom-route-page__saved-meta">
                                                <span className="custom-route-page__saved-journey">
                                                    {origin} {directionSeparator} {destination}
                                                </span>
                                                <span className="custom-route-page__saved-stops">
                                                    {text.stopsCountLabel(route.stops.length)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="custom-route-page__saved-actions">
                                            <Button
                                                type="button"
                                                size="1"
                                                variant="soft"
                                                color="sky"
                                                onClick={() => onApplyRoute?.(route)}
                                            >
                                                <Play size={13} aria-hidden="true" />
                                                {text.useRoute}
                                            </Button>
                                            <IconButton
                                                type="button"
                                                size="1"
                                                variant="soft"
                                                color={isEditingThis ? 'sky' : 'gray'}
                                                aria-label={text.editRoute}
                                                title={text.editRoute}
                                                onClick={() => handleEditSavedRoute(route)}
                                            >
                                                <Pencil size={14} aria-hidden="true" />
                                            </IconButton>
                                            <IconButton
                                                type="button"
                                                size="1"
                                                variant="soft"
                                                color="red"
                                                aria-label={text.deleteRoute}
                                                title={text.deleteRoute}
                                                onClick={() => handleDeleteSavedRoute(route)}
                                            >
                                                <Trash2 size={14} aria-hidden="true" />
                                            </IconButton>
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </aside>

                <form className="custom-route-page__panel custom-route-page__editor-panel" onSubmit={handleSubmit} noValidate>
                <div className="custom-route-page__section">
                    <div className="custom-route-page__route-input-row">
                        <label htmlFor={routeNumberInputId} className="custom-route-page__section-title custom-route-page__route-label">
                            {text.routeNumberSectionTitle}
                        </label>
                        <div className="custom-route-page__route-input-wrap">
                            <input
                                id={routeNumberInputId}
                                type="text"
                                inputMode="text"
                                autoComplete="off"
                                maxLength={MAX_CUSTOM_ROUTE_LENGTH}
                                className="custom-route-page__route-input"
                                placeholder={text.routeNumberPlaceholder}
                                value={routeNumberInput}
                                aria-invalid={showRouteError}
                                aria-describedby={routeNumberRuleId}
                                onChange={handleRouteNumberChange}
                                onBlur={() => setRouteNumberTouched(true)}
                            />
                        </div>
                        <div className="custom-route-page__route-preview" aria-live="polite">
                            <span className="custom-route-page__preview-label">{text.routePreviewLabel}</span>
                            <span style={previewBadgeStyle}>
                                {routeValidation.normalized || '—'}
                            </span>
                        </div>
                    </div>
                    <p id={routeNumberRuleId} className="custom-route-page__section-hint">
                        {text.routeNumberRule}
                    </p>
                    {showRouteError && (
                        <p className="custom-route-page__feedback custom-route-page__feedback--error" role="alert">
                            <AlertCircle size={15} aria-hidden="true" />
                            <span>
                                {routeValidation.errorCode === 'empty'
                                    ? text.routeNumberEmptyError
                                    : text.routeNumberFormatError}
                            </span>
                        </p>
                    )}
                    {routeValidation.valid && (
                        <p className="custom-route-page__feedback custom-route-page__feedback--valid">
                            <CheckCircle2 size={15} aria-hidden="true" />
                            <span>{text.routeNumberValid}</span>
                        </p>
                    )}
                </div>

                <div className="custom-route-page__section">
                    <div className="custom-route-page__section-header">
                        <div className="custom-route-page__section-title-group">
                            <h3 className="custom-route-page__section-title">{text.stopsSectionTitle}</h3>
                            <Badge size="1" variant="soft" color="sky">
                                {text.stopCountBadge(stops.length)}
                            </Badge>
                        </div>
                    </div>
                    <p className="custom-route-page__section-hint">{text.stopsSectionHint}</p>

                    <div className="custom-route-page__stops-layout">
                        <div className="custom-route-page__stops-column">
                            <div className="custom-route-page__add-row">
                                <Button
                                    type="button"
                                    variant="soft"
                                    color="sky"
                                    size="2"
                                    className="custom-route-page__add-stop-button"
                                    onClick={handleAddStopRow}
                                >
                                    <Plus size={16} aria-hidden="true" />
                                    {text.addStop}
                                </Button>
                                <span className="custom-route-page__feedback custom-route-page__feedback--info">
                                    {text.selectedSummary(selectedStops.length)}
                                </span>
                            </div>

                            <ol ref={stopListRef} className="custom-route-page__stop-list">
                                {stopRows.map((row, index) => {
                                    const isOrigin = Boolean(row.stop) && index === firstSelectedRowIndex
                                    const isDestination = Boolean(row.stop) && selectedStops.length >= 2 && index === lastSelectedRowIndex
                                    const isEditingRow = !row.stop || editingRowId === row.rowId
                                    const isFocusedRow = !isEditingRow && focusedStopRowId === row.rowId
                                    const hasCoords = Boolean(row.stop && typeof row.stop.lat === 'number' && typeof row.stop.long === 'number')
                                    return (
                                        <li
                                            key={row.rowId}
                                            data-row-id={row.rowId}
                                            className={`custom-route-page__stop-row${isEditingRow ? '' : ' custom-route-page__stop-row--compact'}${isFocusedRow ? ' custom-route-page__stop-row--focused' : ''}`}
                                        >
                                            <div className="custom-route-page__stop-index">
                                                <span className="custom-route-page__stop-number">{index + 1}</span>
                                                {isOrigin && (
                                                    <Badge size="1" variant="soft" color="green">{text.originTag}</Badge>
                                                )}
                                                {isDestination && (
                                                    <Badge size="1" variant="soft" color="red">{text.destinationTag}</Badge>
                                                )}
                                            </div>
                                            <div className="custom-route-page__stop-select">
                                                {isEditingRow ? (
                                                    <StopSelectDropdown
                                                        inputId={row.rowId}
                                                        ariaLabel={text.stopRowLabel(index)}
                                                        stops={stops}
                                                        value={row.stop}
                                                        autoFocus={editingRowId === row.rowId}
                                                        onBlurCollapse={() => {
                                                            if (row.stop && editingRowId === row.rowId) {
                                                                setEditingRowId(null)
                                                            }
                                                        }}
                                                        onChange={selected => handleStopChange(row.rowId, selected)}
                                                        placeholder={text.stopSelectPlaceholder}
                                                        noOptionsText={text.stopNoResults}
                                                        loadingText={text.stopLoading}
                                                        isLoading={isLoading}
                                                        selectStyles={selectStyles}
                                                        directionLabels={text.stopDirectionLabels}
                                                        language={language}
                                                        menuPortalTarget={menuPortalTarget}
                                                    />
                                                ) : (() => {
                                                    const stopBoundLabel = getStopBoundLabel(row.stop, text.stopDirectionLabels, language)
                                                    return (
                                                    <button
                                                        type="button"
                                                        className="custom-route-page__stop-display"
                                                        aria-label={`${text.stopRowLabel(index)}: ${row.stop.zh} ${row.stop.en} · ${hasCoords ? text.mapLocateStop : text.editStop}`}
                                                        title={hasCoords ? text.mapLocateStop : text.editStop}
                                                        onClick={() => (hasCoords ? handleFocusStopOnMap(row.rowId) : setEditingRowId(row.rowId))}
                                                    >
                                                        <span className="custom-route-page__stop-display-heading">
                                                            <span className="custom-route-page__stop-option-zh">{row.stop.zh}</span>
                                                            {hasCoords && (
                                                                <MapPin size={13} className="custom-route-page__stop-pin-icon" aria-hidden="true" />
                                                            )}
                                                        </span>
                                                        <span className="custom-route-page__stop-option-meta">
                                                            <span className="custom-route-page__stop-option-en">{row.stop.en}</span>
                                                            {stopBoundLabel && (
                                                                <span className="custom-route-page__stop-option-direction" title={stopBoundLabel}>
                                                                    {stopBoundLabel}
                                                                </span>
                                                            )}
                                                            {row.stop.routeHint && (
                                                                <span className="custom-route-page__stop-option-routes">{row.stop.routeHint}</span>
                                                            )}
                                                        </span>
                                                    </button>
                                                    )
                                                })()}
                                            </div>
                                            <div className="custom-route-page__stop-actions">
                                                {!isEditingRow && (
                                                    <IconButton
                                                        type="button"
                                                        size="2"
                                                        variant="soft"
                                                        color="sky"
                                                        aria-label={text.editStop}
                                                        title={text.editStop}
                                                        onClick={() => setEditingRowId(row.rowId)}
                                                    >
                                                        <Pencil size={14} aria-hidden="true" />
                                                    </IconButton>
                                                )}
                                                <IconButton
                                                    type="button"
                                                    size="2"
                                                    variant="soft"
                                                    color="gray"
                                                    disabled={index === 0}
                                                    aria-label={text.moveUp}
                                                    title={text.moveUp}
                                                    onClick={() => handleMoveStopRow(index, -1)}
                                                >
                                                    <ChevronUp size={16} aria-hidden="true" />
                                                </IconButton>
                                                <IconButton
                                                    type="button"
                                                    size="2"
                                                    variant="soft"
                                                    color="gray"
                                                    disabled={index === stopRows.length - 1}
                                                    aria-label={text.moveDown}
                                                    title={text.moveDown}
                                                    onClick={() => handleMoveStopRow(index, 1)}
                                                >
                                                    <ChevronDown size={16} aria-hidden="true" />
                                                </IconButton>
                                                <IconButton
                                                    type="button"
                                                    size="2"
                                                    variant="soft"
                                                    color="red"
                                                    disabled={stopRows.length === 1 && !row.stop}
                                                    aria-label={stopRows.length === 1 ? text.clearStop : text.removeStop}
                                                    title={stopRows.length === 1 ? text.clearStop : text.removeStop}
                                                    onClick={() => handleRemoveStopRow(row.rowId)}
                                                >
                                                    <Trash2 size={15} aria-hidden="true" />
                                                </IconButton>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ol>

                            {!hasEnoughStops && (
                                <p
                                    className={`custom-route-page__feedback ${showStopsError ? 'custom-route-page__feedback--error' : 'custom-route-page__feedback--info'}`}
                                    role={showStopsError ? 'alert' : undefined}
                                >
                                    {showStopsError && <AlertCircle size={15} aria-hidden="true" />}
                                    <span>{text.noStopsSelectedError}</span>
                                </p>
                            )}

                            {hasEmptyStopRows && selectedStops.length > 0 && (
                                <p className="custom-route-page__feedback custom-route-page__feedback--info">
                                    {text.incompleteStopsHint}
                                </p>
                            )}
                        </div>

                        <div className="custom-route-page__map-column">
                            <CustomRouteMap
                                stops={selectedStopEntries}
                                focusedStopRowId={focusedStopRowId}
                                focusTrigger={focusTrigger}
                                onSelectStop={handleMapMarkerSelect}
                                operator={operator}
                                uiMode={uiMode}
                                language={language}
                                text={text}
                            />
                        </div>
                    </div>
                </div>

                {selectedStops.length > 0 && (
                    <div className="custom-route-page__summary">
                        <span style={{ ...previewBadgeStyle, fontSize: '15px', padding: '2px 0' }}>
                            {routeValidation.normalized || '—'}
                        </span>
                        <div className="custom-route-page__summary-journey">
                            <span>{language === 'en' ? firstSelectedStop.en : firstSelectedStop.zh}</span>
                            <ArrowRight size={14} aria-hidden="true" />
                            <span>{language === 'en' ? lastSelectedStop.en : lastSelectedStop.zh}</span>
                        </div>
                        <Badge size="1" variant="soft" color="gray">
                            {text.stopsCountLabel(selectedStops.length)}
                        </Badge>
                    </div>
                )}

                <div className="custom-route-page__footer-actions">
                    <Button
                        type="button"
                        variant="soft"
                        color="gray"
                        size="2"
                        onClick={handleReset}
                    >
                        <RotateCcw size={15} aria-hidden="true" />
                        {editingCustomId ? text.cancelEdit : text.resetForm}
                    </Button>
                    <div className="custom-route-page__submit-group">
                        <Button
                            type="submit"
                            variant="solid"
                            color="sky"
                            size="3"
                            disabled={!canSubmit}
                        >
                            <Play size={16} aria-hidden="true" />
                            {editingCustomId ? text.submitUpdate : text.submitCreate}
                        </Button>
                    </div>
                </div>
            </form>
            </div>
        </section>
    )
})
