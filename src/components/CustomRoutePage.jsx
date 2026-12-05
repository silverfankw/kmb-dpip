import '@styles/routeSearch/customRoutePage.css'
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
    Pencil,
    Play,
    Plus,
    RotateCcw,
    Search,
    Trash2,
} from 'lucide-react'
import { useRouteTypeStyle, useWindowSize } from '@hooks'
import { deleteCustomRoute, upsertCustomRoute } from '@store/routeSlice'
import {
    MAX_CUSTOM_ROUTE_LENGTH,
    MIN_CUSTOM_ROUTE_STOPS,
    createCustomRoute,
    filterStops,
    getDirectionSeparator,
    normalizeCustomRouteNumber,
    validateCustomRouteNumber,
} from '@utils'
import { getAppTextConfig, getCustomRouteConfig } from './sharedComponentConfig'
import { SELECT_THEME, createRouteSelectStyles } from './DPIP/ControlPanel/routeQueryStyles'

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

const StopOption = (props) => {
    const { data } = props
    return (
        <components.Option {...props}>
            <div className="custom-route-page__stop-option">
                <span className="custom-route-page__stop-option-zh">{data.zh}</span>
                <span className="custom-route-page__stop-option-meta">
                    <span className="custom-route-page__stop-option-en">{data.en}</span>
                </span>
            </div>
        </components.Option>
    )
}

const StopSingleValue = (props) => {
    const { data } = props
    return (
        <components.SingleValue {...props}>
            <div className="custom-route-page__stop-option">
                <span className="custom-route-page__stop-option-zh">{data.zh}</span>
                <span className="custom-route-page__stop-option-meta">
                    <span className="custom-route-page__stop-option-en">{data.en}</span>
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
    placeholder,
    noOptionsText,
    loadingText,
    isLoading,
    selectStyles,
    menuPortalTarget,
}) {
    const [searchQuery, setSearchQuery] = useState('')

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
            inputId={inputId}
            instanceId={inputId}
            aria-label={ariaLabel}
            classNamePrefix="customStopSelect"
            components={stopSelectComponents}
            styles={selectStyles}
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
    const [routeNumberInput, setRouteNumberInput] = useState('')
    const [routeNumberTouched, setRouteNumberTouched] = useState(false)
    const [stopRows, setStopRows] = useState(() => [createStopRow()])
    const [submitAttempted, setSubmitAttempted] = useState(false)

    // Reset form rows when switching bus operator so stop IDs always belong to active operator.
    useEffect(() => {
        setEditingCustomId(null)
        setRouteNumberInput('')
        setRouteNumberTouched(false)
        setStopRows([createStopRow()])
        setSubmitAttempted(false)
    }, [operator])

    const routeValidation = useMemo(
        () => validateCustomRouteNumber(routeNumberInput),
        [routeNumberInput]
    )

    const selectedStops = useMemo(
        () => stopRows.map(row => row.stop).filter(Boolean),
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
    }, [])

    const handleAddStopRow = useCallback(() => {
        setStopRows(current => [...current, createStopRow()])
    }, [])

    const handleRemoveStopRow = useCallback((rowId) => {
        setStopRows(current => {
            if (current.length <= 1) {
                return [createStopRow()]
            }
            return current.filter(row => row.rowId !== rowId)
        })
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
        setRouteNumberInput('')
        setRouteNumberTouched(false)
        setStopRows([createStopRow()])
        setSubmitAttempted(false)
    }, [])

    const handleEditSavedRoute = useCallback((route) => {
        setEditingCustomId(route.customId)
        setRouteNumberInput(route.route)
        setRouteNumberTouched(true)
        setStopRows(route.stops.map(stop => createStopRow(stop)))
        setSubmitAttempted(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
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

            <form className="custom-route-page__panel" onSubmit={handleSubmit} noValidate>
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
                        <Button
                            type="button"
                            variant="soft"
                            color="sky"
                            size="2"
                            onClick={handleAddStopRow}
                        >
                            <Plus size={16} aria-hidden="true" />
                            {text.addStop}
                        </Button>
                    </div>
                    <p className="custom-route-page__section-hint">{text.stopsSectionHint}</p>

                    <ol className="custom-route-page__stop-list">
                        {stopRows.map((row, index) => {
                            const isOrigin = Boolean(row.stop) && index === firstSelectedRowIndex
                            const isDestination = Boolean(row.stop) && selectedStops.length >= 2 && index === lastSelectedRowIndex
                            return (
                                <li key={row.rowId} className="custom-route-page__stop-row">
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
                                        <StopSelectDropdown
                                            inputId={row.rowId}
                                            ariaLabel={text.stopRowLabel(index)}
                                            stops={stops}
                                            value={row.stop}
                                            onChange={selected => handleStopChange(row.rowId, selected)}
                                            placeholder={text.stopSelectPlaceholder}
                                            noOptionsText={text.stopNoResults}
                                            loadingText={text.stopLoading}
                                            isLoading={isLoading}
                                            selectStyles={selectStyles}
                                            menuPortalTarget={menuPortalTarget}
                                        />
                                    </div>
                                    <div className="custom-route-page__stop-actions">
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

                    <div className="custom-route-page__add-row">
                        <span className="custom-route-page__feedback custom-route-page__feedback--info">
                            {text.selectedSummary(selectedStops.length)}
                        </span>
                    </div>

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

            {customRoutes.length > 0 && (
                <div className="custom-route-page__panel">
                    <h3 className="custom-route-page__section-title">{text.savedRoutesTitle}</h3>
                    <ul className="custom-route-page__saved-list">
                        {customRoutes.map(route => {
                            const origin = language === 'en' ? route.orig_en : route.orig_tc
                            const destination = language === 'en' ? route.dest_en : route.dest_tc
                            return (
                                <li key={route.customId} className="custom-route-page__saved-item">
                                    <div className="custom-route-page__saved-info">
                                        <span
                                            style={{
                                                ...getRouteStyle(route.route),
                                                width: 'auto',
                                                minWidth: '68px',
                                                padding: '3px 8px',
                                                borderRadius: '4px',
                                                fontSize: '15px',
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
                                            size="2"
                                            variant="soft"
                                            color="sky"
                                            onClick={() => onApplyRoute?.(route)}
                                        >
                                            <Play size={14} aria-hidden="true" />
                                            {text.useRoute}
                                        </Button>
                                        <IconButton
                                            type="button"
                                            size="2"
                                            variant="soft"
                                            color="gray"
                                            aria-label={text.editRoute}
                                            title={text.editRoute}
                                            onClick={() => handleEditSavedRoute(route)}
                                        >
                                            <Pencil size={15} aria-hidden="true" />
                                        </IconButton>
                                        <IconButton
                                            type="button"
                                            size="2"
                                            variant="soft"
                                            color="red"
                                            aria-label={text.deleteRoute}
                                            title={text.deleteRoute}
                                            onClick={() => handleDeleteSavedRoute(route)}
                                        >
                                            <Trash2 size={15} aria-hidden="true" />
                                        </IconButton>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            )}
        </section>
    )
})
