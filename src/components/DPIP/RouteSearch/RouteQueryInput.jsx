import "@styles/routeSearch/asyncSelect.css"
import { IconButton } from '@radix-ui/themes'
import { Filter, Search, X } from 'lucide-react'

import { lazy, memo, Suspense, useCallback, useId, useMemo, useRef, useState, useEffect } from "react"
import Select, { components } from 'react-select'

import { shallowEqual, useSelector, useDispatch } from 'react-redux'
import { selectRouteThunk } from "@store/routeSelectionSlice"
import { useWindowSize, useRouteTypeStyle } from "@hooks"
import { RouteNumber, RouteDetails } from '@components'
import {
    createRouteOption,
    filterRouteOptionsByType,
    buildRouteSearchIndex,
    getRouteSearchResult,
    getAvailableRouteTypes,
    getRouteTypeMeta,
    toggleRouteTypeSelection,
} from "@utils"
import { getAppTextConfig } from '@components/sharedComponentConfig'
import { RouteTypeFilterBar } from './RouteTypeFilterBar.jsx'
import { SELECT_THEME, createRouteSelectStyles } from './routeQueryStyles.js'

const RouteSearchKeypad = lazy(() =>
    import('./RouteSearchKeypad').then(module => ({ default: module.RouteSearchKeypad }))
)

const getOptionContentStyle = (isMobile) => ({
    display: "flex",
    gap: isMobile ? "2px" : "4px",
    alignItems: "center",
    fontSize: isMobile ? "14px" : "18px",
    fontWeight: 600,
    minWidth: 0,
})

const RouteOptionContent = ({ componentType, data, compact = false, isMobile, getRouteStyle, ...props }) => {
    const {
        routeLabel,
        originLabel,
        destinationLabel,
        specialRemarkLabel = '',
        isSpecial,
        isCancelled,
        isCustom,
    } = data

    const WrappedComponent = componentType === 'Option' ? components.Option : components.SingleValue

    const style = getOptionContentStyle(isMobile)

    return (
        <WrappedComponent {...props} data={data}>
            <div style={style}>
                <RouteNumber
                    route={routeLabel}
                    operator={data.detail.operator}
                    isSpecial={isSpecial}
                    isCancelled={isCancelled}
                    isCustom={isCustom}
                    componentType={componentType}
                    isMobile={isMobile}
                    getRouteStyle={getRouteStyle}
                />
                {!(componentType === 'SingleValue' && compact) && (
                    <RouteDetails
                        origin={originLabel}
                        destination={destinationLabel}
                        remark={specialRemarkLabel}
                        singleLine={componentType === 'SingleValue'}
                    />
                )}
            </div>
        </WrappedComponent >
    )
}

const RouteSelectMenu = (props) => {
    const {
        isFilterOpen,
        availableTypes,
        activeTypes,
        onToggleType,
        language,
        uiMode,
    } = props.selectProps.routeQueryContext

    return (
        <components.Menu {...props}>
            {isFilterOpen && availableTypes.length > 0 && (
                <RouteTypeFilterBar
                    types={availableTypes}
                    selectedTypes={activeTypes}
                    onToggleType={onToggleType}
                    language={language}
                    uiMode={uiMode}
                    preventFocusLoss
                />
            )}
            {props.children}
        </components.Menu>
    )
}

const RouteSelectIndicatorsContainer = (props) => {
    const {
        activeTypeMetas,
        clearFilterLabel,
        onToggleType,
        language,
    } = props.selectProps.routeQueryContext

    const visibleTypeMetas = activeTypeMetas.slice(0, 2)
    const overflowCount = activeTypeMetas.length - visibleTypeMetas.length

    return (
        <components.IndicatorsContainer {...props}>
            {activeTypeMetas.length > 0 && (
                <div className="route-query__active-types">
                    {visibleTypeMetas.map(meta => {
                        const label = language === 'en' ? meta.en : meta.zh
                        return (
                            <button
                                key={meta.code}
                                type="button"
                                className="route-query__active-type"
                                aria-label={`${clearFilterLabel}: ${label}`}
                                title={`${clearFilterLabel}: ${label}`}
                                onMouseDown={event => {
                                    event.preventDefault()
                                    event.stopPropagation()
                                }}
                                onTouchEnd={event => event.stopPropagation()}
                                onKeyDown={event => event.stopPropagation()}
                                onClick={event => {
                                    event.stopPropagation()
                                    onToggleType(meta.code)
                                }}
                            >
                                <span
                                    className="route-type-filter__dot"
                                    aria-hidden="true"
                                    style={{
                                        backgroundColor: meta.dotColor,
                                        ...(meta.dotRing && {
                                            boxShadow: `0 0 0 1.5px ${meta.dotRing}`,
                                        }),
                                    }}
                                />
                                <span className="route-query__active-type-label">{label}</span>
                                <span className="route-query__active-type-clear" aria-hidden="true">
                                    <X size={12} />
                                </span>
                            </button>
                        )
                    })}
                    {overflowCount > 0 && (
                        <button
                            type="button"
                            className="route-query__active-type route-query__active-type--overflow"
                            aria-label={clearFilterLabel}
                            title={clearFilterLabel}
                            onMouseDown={event => {
                                event.preventDefault()
                                event.stopPropagation()
                            }}
                            onTouchEnd={event => event.stopPropagation()}
                            onKeyDown={event => event.stopPropagation()}
                            onClick={event => {
                                event.stopPropagation()
                                onToggleType(null)
                            }}
                        >
                            <span>+{overflowCount}</span>
                            <span className="route-query__active-type-clear" aria-hidden="true">
                                <X size={12} />
                            </span>
                        </button>
                    )}
                </div>
            )}
            {props.children}
        </components.IndicatorsContainer>
    )
}

const RouteSelectControl = (props) => {
    const {
        selectTheme,
        availableTypesCount,
        isFilterOpen,
        activeTypesCount,
        filterLabel,
        isRoutesLoading,
        onFilterButtonClick,
    } = props.selectProps.routeQueryContext

    return (
        <components.Control {...props}>
            <Search
                size={18}
                aria-hidden="true"
                style={{
                    color: props.isFocused
                        ? selectTheme.focusedIcon
                        : selectTheme.icon,
                    marginLeft: "12px",
                    marginRight: availableTypesCount > 0 ? "6px" : "8px",
                    flexShrink: 0,
                }}
            />
            {availableTypesCount > 0 && (
                <button
                    type="button"
                    className={`route-query__filter-btn${isFilterOpen ? ' route-query__filter-btn--open' : ''}${activeTypesCount > 0 ? ' route-query__filter-btn--active' : ''}`}
                    aria-label={filterLabel}
                    aria-expanded={isFilterOpen}
                    aria-pressed={isFilterOpen}
                    title={filterLabel}
                    disabled={isRoutesLoading}
                    onMouseDown={event => {
                        event.preventDefault()
                        event.stopPropagation()
                    }}
                    onTouchEnd={event => event.stopPropagation()}
                    onKeyDown={event => event.stopPropagation()}
                    onClick={onFilterButtonClick}
                >
                    <Filter size={14} aria-hidden="true" />
                    {activeTypesCount > 0 && (
                        <span className="route-query__filter-count">{activeTypesCount}</span>
                    )}
                </button>
            )}
            {props.children}
        </components.Control>
    )
}

const RouteSelectClearIndicator = ({ clearValue, selectProps }) => {
    const { clearSearchLabel, selectRef } = selectProps.routeQueryContext

    return (
        <IconButton
            type="button"
            variant="ghost"
            color="gray"
            size="2"
            className="route-query__clear"
            aria-label={clearSearchLabel}
            title={clearSearchLabel}
            onMouseDown={event => {
                event.preventDefault()
                event.stopPropagation()
            }}
            onTouchEnd={event => event.stopPropagation()}
            onKeyDown={event => event.stopPropagation()}
            onClick={event => {
                event.stopPropagation()
                clearValue()
                selectRef.current?.focus()
            }}
        >
            <X size={16} aria-hidden="true" />
        </IconButton>
    )
}

const RouteSelectOption = (props) => {
    const { isMobile, getRouteStyle } = props.selectProps.routeQueryContext

    return (
        <RouteOptionContent
            {...props}
            componentType="Option"
            isMobile={isMobile}
            getRouteStyle={getRouteStyle}
        />
    )
}

const RouteSelectSingleValue = (props) => {
    const { compact, isMobile, getRouteStyle } = props.selectProps.routeQueryContext

    return (
        <RouteOptionContent
            {...props}
            componentType="SingleValue"
            compact={compact}
            isMobile={isMobile}
            getRouteStyle={getRouteStyle}
        />
    )
}

const RouteSelectInput = (props) => {
    const { hintId } = props.selectProps.routeQueryContext

    return (
        <components.Input
            {...props}
            aria-describedby={[props['aria-describedby'], hintId].filter(Boolean).join(' ')}
        />
    )
}

const ROUTE_SELECT_COMPONENTS = {
    Control: RouteSelectControl,
    Menu: RouteSelectMenu,
    IndicatorsContainer: RouteSelectIndicatorsContainer,
    Option: RouteSelectOption,
    SingleValue: RouteSelectSingleValue,
    Input: RouteSelectInput,
    ClearIndicator: RouteSelectClearIndicator,
    IndicatorSeparator: null,
}

export const RouteQueryInput = memo(function RouteQueryInput({
    compact = false, label = '', labelClassName = '', operator = 'kmb', selectedRoute, onRouteSelect,
}) {
    const { isMobile, isDesktop } = useWindowSize()
    const getRouteStyle = useRouteTypeStyle(operator)
    const dispatch = useDispatch()
    const selectRef = useRef(null)
    const inputId = useId()
    const hintId = `${inputId}-hint`
    const routes = useSelector(state => operator === 'ctb' ? state.route.ctbRoutes : state.route.routes)
    const isRoutesLoading = useSelector(state => state.route.isLoading)
    const storedRouteDetail = useSelector(state => operator === 'kmb' ? state.routeSelection.routeDetail : null)
    const routeDetail = operator === 'kmb' ? storedRouteDetail : selectedRoute
    const { uiMode, language } = useSelector(state => ({
        uiMode: state.userPreference.uiMode,
        language: state.userPreference.language,
    }), shallowEqual)
    const appText = getAppTextConfig(language)
    const selectTheme = SELECT_THEME

    const [selectedOption, setSelectedOption] = useState(null)
    const [selectedTypes, setSelectedTypes] = useState([])
    const [inputValue, setInputValue] = useState('')
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isFilterOpen, setIsFilterOpen] = useState(false)
    const [isKeypadOpen, setIsKeypadOpen] = useState(false)

    useEffect(() => {
        setSelectedTypes([])
        setInputValue('')
        setIsMenuOpen(false)
        setIsFilterOpen(false)
    }, [operator])

    useEffect(() => {
        if (routeDetail && Object.keys(routeDetail).length > 0) {
            setSelectedOption(createRouteOption(routeDetail, language))
        } else {
            setSelectedOption(null)
        }
    }, [routeDetail, language])

    useEffect(() => {
        if (!isMobile) setIsKeypadOpen(false)
    }, [isMobile])

    const availableTypes = useMemo(
        () => getAvailableRouteTypes(routes, operator),
        [routes, operator]
    )

    const activeTypes = useMemo(() => {
        if (!selectedTypes.length) return []
        const availableSet = new Set(availableTypes.map(item => item.code))
        return selectedTypes.filter(code => availableSet.has(code))
    }, [availableTypes, selectedTypes])

    const activeTypeMetas = useMemo(
        () => activeTypes.map(code => getRouteTypeMeta(operator, code)),
        [activeTypes, operator]
    )

    const handleToggleType = useCallback(code => {
        setSelectedTypes(prev => toggleRouteTypeSelection(prev, code, operator))
    }, [operator])

    const routeOptions = useMemo(
        () => routes?.map(route => createRouteOption(route, language)) ?? [],
        [routes, language]
    )

    const filteredRouteOptions = useMemo(
        () => filterRouteOptionsByType(routeOptions, activeTypes),
        [routeOptions, activeTypes]
    )

    const maxSearchResults = activeTypes.length > 0 && !(activeTypes.length === 1 && activeTypes[0] === 'REG') ? 150 : 50

    const searchIndex = useMemo(
        () => buildRouteSearchIndex(filteredRouteOptions, maxSearchResults),
        [filteredRouteOptions, maxSearchResults]
    )

    const defaultOptions = useMemo(() => {
        if (activeTypes.length > 0) {
            return getRouteSearchResult(searchIndex, '').matches
        }

        const selectedRouteKey = selectedOption?.detail?.route?.toUpperCase() ?? ''
        const preferredOptions = getRouteSearchResult(searchIndex, selectedRouteKey).matches

        if (!selectedOption) {
            return preferredOptions
        }

        const dedupedOptions = preferredOptions.filter(option => option.value !== selectedOption.value)
        return [selectedOption, ...dedupedOptions]
    }, [activeTypes.length, searchIndex, selectedOption])

    const visibleOptions = useMemo(() => {
        const normalizedInput = inputValue.trim().toUpperCase()
        if (!normalizedInput) {
            return defaultOptions
        }
        return getRouteSearchResult(searchIndex, normalizedInput).matches
    }, [defaultOptions, inputValue, searchIndex])

    const handleInputChange = useCallback((nextValue) => {
        setInputValue(nextValue)
    }, [])

    const handleSelect = useCallback((option) => {
        if (!option) {
            setSelectedOption(null)
            return
        }
        if (onRouteSelect) {
            onRouteSelect(option.detail)
        } else {
            dispatch(selectRouteThunk({ routeDetail: option.detail, routes }))
        }
        setSelectedOption(option)
    }, [dispatch, routes, onRouteSelect])

    const handleFilterButtonClick = useCallback(event => {
        event.stopPropagation()
        if (!isMenuOpen) {
            setIsFilterOpen(true)
            setIsMenuOpen(true)
            selectRef.current?.focus()
        } else {
            setIsFilterOpen(open => !open)
        }
    }, [isMenuOpen])

    const routeQueryContext = useMemo(() => ({
        selectTheme,
        selectRef,
        hintId,
        compact,
        isMobile,
        getRouteStyle,
        language,
        uiMode,
        isRoutesLoading,
        isFilterOpen,
        availableTypes,
        availableTypesCount: availableTypes.length,
        activeTypes,
        activeTypesCount: activeTypes.length,
        activeTypeMetas,
        filterLabel: appText.routeTypeFilterLabel,
        clearFilterLabel: appText.clearRouteTypeFilter,
        clearSearchLabel: appText.clearRouteSearch,
        onToggleType: handleToggleType,
        onFilterButtonClick: handleFilterButtonClick,
    }), [
        selectTheme,
        hintId,
        compact,
        isMobile,
        getRouteStyle,
        language,
        uiMode,
        isRoutesLoading,
        isFilterOpen,
        availableTypes,
        activeTypes,
        activeTypeMetas,
        appText.routeTypeFilterLabel,
        appText.clearRouteTypeFilter,
        appText.clearRouteSearch,
        handleToggleType,
        handleFilterButtonClick,
    ])

    const selectStyles = useMemo(
        () => createRouteSelectStyles(isMobile, selectTheme, isDesktop),
        [isDesktop, isMobile, selectTheme]
    )

    const menuPortalTarget = typeof document !== 'undefined'
        ? (document.querySelector('.radix-themes') ?? document.body)
        : undefined

    // Search navigation must not reach the simulator's window-level stop shortcuts.
    return (
        <div className="route-query" data-theme={uiMode} onKeyDown={event => event.stopPropagation()}>
            <div className="route-query__header">
                <label htmlFor={inputId} className={`route-query__label ${labelClassName}`}>
                    {label || appText.routeLabel}
                </label>
                <p id={hintId} className="route-query__hint">
                    {language === 'en' ? '(' : '（'}
                    {selectedOption ? appText.routeChangeHint : appText.routeSearchHint}
                    {language === 'en' ? ')' : '）'}
                </p>
            </div>
            {isMobile ? (
                <>
                    <button
                        id={inputId}
                        type="button"
                        className="route-query__mobile-trigger"
                        aria-haspopup="dialog"
                        aria-expanded={isKeypadOpen}
                        aria-describedby={hintId}
                        disabled={isRoutesLoading}
                        onClick={() => setIsKeypadOpen(true)}
                    >
                        <Search size={18} aria-hidden="true" />
                        {selectedOption ? (
                            <>
                                <RouteNumber
                                    operator={operator}
                                    route={selectedOption.routeLabel}
                                    isSpecial={selectedOption.isSpecial}
                                    isCancelled={selectedOption.isCancelled}
                                    isCustom={selectedOption.isCustom}
                                    componentType="SingleValue"
                                    isMobile
                                    getRouteStyle={getRouteStyle}
                                />
                                {!compact && (
                                    <RouteDetails
                                        origin={selectedOption.originLabel}
                                        destination={selectedOption.destinationLabel}
                                        remark={selectedOption.specialRemarkLabel}
                                    />
                                )}
                            </>
                        ) : (
                            <span>{isRoutesLoading ? appText.loadingRoutes : appText.routeInputPlaceholder}</span>
                        )}
                        {activeTypeMetas.length > 0 && (
                            <span className="route-query__mobile-type-badge">
                                <span
                                    className="route-type-filter__dot"
                                    aria-hidden="true"
                                    style={{
                                        backgroundColor: activeTypeMetas[0].dotColor,
                                        ...(activeTypeMetas[0].dotRing && {
                                            boxShadow: `0 0 0 1.5px ${activeTypeMetas[0].dotRing}`,
                                        }),
                                    }}
                                />
                                <span>
                                    {language === 'en' ? activeTypeMetas[0].en : activeTypeMetas[0].zh}
                                    {activeTypeMetas.length > 1 ? ` +${activeTypeMetas.length - 1}` : ''}
                                </span>
                            </span>
                        )}
                    </button>
                    {isKeypadOpen && (
                        <Suspense fallback={null}>
                            <RouteSearchKeypad
                                searchIndex={searchIndex}
                                availableTypes={availableTypes}
                                selectedTypes={activeTypes}
                                onToggleType={handleToggleType}
                                language={language}
                                uiMode={uiMode}
                                onClose={() => setIsKeypadOpen(false)}
                                onSelect={option => {
                                    handleSelect(option)
                                    setIsKeypadOpen(false)
                                }}
                            />
                        </Suspense>
                    )}
                </>
            ) : <Select
                ref={selectRef}
                inputId={inputId}
                instanceId={inputId}
                components={ROUTE_SELECT_COMPONENTS}
                routeQueryContext={routeQueryContext}
                classNamePrefix="routeInputSelect"
                menuPortalTarget={isMobile ? undefined : menuPortalTarget}
                menuPosition={isMobile ? "absolute" : "fixed"}
                styles={selectStyles}
                isDisabled={isRoutesLoading}
                isClearable
                blurInputOnSelect
                menuIsOpen={isMenuOpen}
                onMenuOpen={() => setIsMenuOpen(true)}
                onMenuClose={() => {
                    setIsMenuOpen(false)
                    setIsFilterOpen(false)
                }}
                options={visibleOptions}
                inputValue={inputValue}
                onInputChange={handleInputChange}
                placeholder={isRoutesLoading ? appText.loadingRoutes : appText.routeInputPlaceholder}
                loadingMessage={() => appText.searchRoutes}
                noOptionsMessage={() => appText.routeSearchNoResults}
                isLoading={isRoutesLoading}
                filterOption={null}
                value={selectedOption}
                onChange={handleSelect}
            />}
        </div>
    )
})
