import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { shallowEqual, useDispatch, useSelector } from 'react-redux'
import { Badge, SegmentedControl } from '@radix-ui/themes'
import {
    Bell, ChevronDown, ChevronUp, Languages, Moon, Ratio, Settings, Sun,
} from 'lucide-react'
import { setLanguage, setUiMode } from '@store/userPreferenceSlice'
import { getAppTextConfig, getFooterConfig } from '@components/sharedComponentConfig'
import { NavButtonGroup, ToggleButtonGroup, FuncButtonGroup, DriverInfoInputGroup } from '@components'
import { RouteDataStatus } from '@components/Layout/RouteDataStatus'
import { ControlButton } from './ControlButton'
import { getControlPanelText } from './controlPanelConfig'
import { StopBellButton } from './ToggleButtonGroup'
import { CompartmentSceneButton, MonitorModeButton, RouteMapButton } from './FuncButtonGroup'
import { useWindowSize } from '@hooks'
import {
    desktopControlPositions, readDesktopControlPreferences, saveDesktopControlPreferences,
} from './desktopControlPreferences'
import {
    COMPARTMENT_VARIANTS,
    DEFAULT_COMPARTMENT_VARIANT,
} from '@components/BusCompartment/busCompartmentProjection'
import '@styles/controlPanel/controlPanel.css'

export const ControlPanel = memo(function ControlPanel({
    mainScreenTarget,
    secScreenTarget,
    mainMonitorMode = 'normal',
    isMainMonitorWide,
    onToggleMainMonitorStyle,
    isRouteMapOpen = false,
    onToggleRouteMap,
    compartmentVariant = DEFAULT_COMPARTMENT_VARIANT,
    onCompartmentVariantChange,
    uiMode = 'night',
    operator = 'kmb',
    navigation,
    routeSelected,
}) {
    const dispatch = useDispatch()
    const isKmb = operator === 'kmb'
    const isCompartmentActive = isKmb && compartmentVariant !== 'off'
    const { customizeDriverInfoToggle, language, stopPressed, showHandrailNotice, showMindDoorNotice } = useSelector(state => ({
        customizeDriverInfoToggle: state.userPreference.customizeDriverInfoToggle,
        language: state.userPreference.language,
        stopPressed: state.userPreference.stopPressed,
        showHandrailNotice: state.userPreference.showHandrailNotice,
        showMindDoorNotice: state.userPreference.showMindDoorNotice,
    }), shallowEqual)
    const text = getControlPanelText(language)
    const appText = getAppTextConfig(language)
    const footerText = getFooterConfig(language)
    const isLight = uiMode === 'light'
    const { isDesktop } = useWindowSize()
    const [mobileSection, setMobileSection] = useState(null)
    const [desktopPreferences, setDesktopPreferences] = useState(readDesktopControlPreferences)
    const [settingsOpen, setSettingsOpen] = useState(false)
    const desktopCollapsed = desktopPreferences.collapsed
    const controlsId = useId()
    const settingsId = useId()
    const desktopToggleRef = useRef(null)
    const settingsToggleRef = useRef(null)
    const mobileTabsRef = useRef(null)
    const panelRef = useRef(null)
    const settingsOpenRef = useRef(settingsOpen)
    settingsOpenRef.current = settingsOpen
    const hasActiveAlerts = isKmb && (stopPressed || showHandrailNotice || showMindDoorNotice)
    const activeNotice = !isKmb ? '' : showHandrailNotice ? text.handrailActive : showMindDoorNotice ? text.doorActive : ''

    useEffect(() => {
        saveDesktopControlPreferences(desktopPreferences)
    }, [desktopPreferences])

    useEffect(() => {
        if (!settingsOpen && !mobileSection) return
        const handlePointerDown = (event) => {
            if (panelRef.current?.contains(event.target)) return
            if (event.target?.closest?.('[data-radix-popper-content-wrapper], [role="menu"]')) return
            if (document.querySelector('[data-radix-popper-content-wrapper] [role="menu"][data-state="open"]')) return
            setSettingsOpen(false)
            setMobileSection(null)
        }
        document.addEventListener('pointerdown', handlePointerDown)
        return () => document.removeEventListener('pointerdown', handlePointerDown)
    }, [settingsOpen, mobileSection])

    useLayoutEffect(() => {
        const panel = panelRef.current
        const layout = panel?.closest('.app-layout')
        if (!panel || !layout) return
        let lastHeight = ''
        let pendingFrame = null
        const updateHeight = () => {
            if (settingsOpenRef.current) return
            const height = `${Math.ceil(panel.getBoundingClientRect().height)}px`
            if (height === lastHeight) return
            lastHeight = height
            layout.style.setProperty('--mobile-controls-height', height)
            layout.style.setProperty('--desktop-controls-height', height)
        }
        const scheduleUpdate = () => {
            if (pendingFrame !== null) return
            pendingFrame = requestAnimationFrame(() => {
                pendingFrame = null
                updateHeight()
            })
        }
        updateHeight()
        const observer = new ResizeObserver(scheduleUpdate)
        observer.observe(panel)
        return () => {
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
            layout.style.removeProperty('--mobile-controls-height')
            layout.style.removeProperty('--desktop-controls-height')
        }
    }, [])

    const toggleSection = (section) => setMobileSection(current => current === section ? null : section)
    const toggleDesktopCollapsed = () => {
        setSettingsOpen(false)
        setDesktopPreferences(current => ({ ...current, collapsed: !current.collapsed }))
    }
    const closeOnEscape = (event) => {
        if (event.key !== 'Escape') return
        if (isDesktop) {
            event.stopPropagation()
            if (settingsOpen) {
                setSettingsOpen(false)
                settingsToggleRef.current?.querySelector('button')?.focus()
            } else {
                setDesktopPreferences(current => ({ ...current, collapsed: true }))
                desktopToggleRef.current?.querySelector('button')?.focus()
            }
            return
        }
        if (!mobileSection) return
        mobileTabsRef.current?.querySelector(`[aria-controls="control-${mobileSection}-section"]`)?.focus()
        setMobileSection(null)
    }

    return (
        <div
            ref={panelRef}
            className="control-panel"
            data-company={operator}
            data-theme={uiMode}
            data-mobile-section={mobileSection || ''}
            data-desktop-collapsed={desktopCollapsed}
            data-desktop-position={desktopPreferences.position}
            data-settings-open={settingsOpen}
            onKeyDown={closeOnEscape}
        >
            <div className="control-panel__desktop-header">
                <h2 className="control-panel__heading">{text.quickControls}</h2>
                {isDesktop && desktopCollapsed && (
                    <div className="control-panel__collapsed-navigation">
                        <NavButtonGroup navigation={navigation} compact />
                        {isKmb && (
                            <MonitorModeButton
                                mainMonitorMode={mainMonitorMode}
                                isMainMonitorWide={isMainMonitorWide}
                                onToggleMainMonitorStyle={onToggleMainMonitorStyle}
                                disabled={isCompartmentActive}
                                compact
                            />
                        )}
                        {isKmb && <StopBellButton compact />}
                    </div>
                )}
                <div className="control-panel__active-alerts" role="status" aria-atomic="true">
                    {isKmb && stopPressed && (
                        <Badge color="red" variant="soft" size="2" className="control-panel__alert-badge control-panel__alert-badge--bell">
                            {text.bellActive}
                        </Badge>
                    )}
                    {activeNotice && (
                        <Badge color="amber" variant="soft" size="2" className="control-panel__alert-badge">
                            {activeNotice}
                        </Badge>
                    )}
                </div>
                <div ref={desktopToggleRef}>
                    <ControlButton
                        icon={desktopCollapsed ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        label={desktopCollapsed ? text.expandControls : text.collapseControls}
                        aria-expanded={!desktopCollapsed}
                        aria-controls={controlsId}
                        onClick={toggleDesktopCollapsed}
                    />
                </div>
            </div>
            <div id={controlsId} className="control-panel__body">
                <section className="control-panel__section control-panel__section--navigation" aria-labelledby="control-navigation-title">
                    <h2 id="control-navigation-title" className="control-panel__heading">{text.navigation}</h2>
                    <NavButtonGroup navigation={navigation} />
                </section>

                <div id={settingsId} className="control-panel__settings">
                    <section id="control-display-section" className="control-panel__section control-panel__section--display" aria-labelledby="control-display-title">
                        <h2 id="control-display-title" className="control-panel__heading">{text.display}</h2>
                        <FuncButtonGroup
                            mainScreenTarget={mainScreenTarget}
                            secScreenTarget={secScreenTarget}
                            mainMonitorMode={mainMonitorMode}
                            isMainMonitorWide={isMainMonitorWide}
                            onToggleMainMonitorStyle={onToggleMainMonitorStyle}
                            includeMode={isKmb && !isDesktop}
                            includeRouteMap={!isDesktop}
                            isRouteMapOpen={isRouteMapOpen}
                            onToggleRouteMap={onToggleRouteMap}
                            includeCompartment={isKmb && !isDesktop}
                            compartmentVariant={compartmentVariant}
                            onCompartmentVariantChange={onCompartmentVariantChange}
                            includeAuxiliary={isKmb}
                            routeSelected={routeSelected}
                />
                        <div className="control-panel__preferences" role="group" aria-label={appText.preferences}>
                            <ControlButton
                                tile
                                icon={<Languages size={18} />}
                                label={language === 'en' ? '繁中' : 'English'}
                                accessibleLabel={language === 'en' ? 'Switch to Traditional Chinese' : '切換為英文'}
                                onClick={() => dispatch(setLanguage(language === 'en' ? 'zh' : 'en'))}
                            />
                            <ControlButton
                                tile
                                icon={isLight ? <Moon size={18} /> : <Sun size={18} />}
                                label={isLight ? appText.nightMode : appText.dayMode}
                                accessibleLabel={footerText.modeToggle[uiMode]}
                                onClick={() => dispatch(setUiMode(isLight ? 'night' : 'light'))}
                            />
                        </div>
                        {isKmb && onCompartmentVariantChange && (
                            <div className="control-panel__position-settings" role="group" aria-label={text.compartmentScene}>
                                <span className="control-panel__heading">{text.compartmentScene}</span>
                                <SegmentedControl.Root
                                    size="2"
                                    value={compartmentVariant}
                                    onValueChange={onCompartmentVariantChange}
                                >
                                    {COMPARTMENT_VARIANTS.map(variantKey => (
                                        <SegmentedControl.Item key={variantKey} value={variantKey}>
                                            {appText.compartmentVariantsShort[variantKey]}
                                        </SegmentedControl.Item>
                                    ))}
                                </SegmentedControl.Root>
                            </div>
                        )}
                        <div className="control-panel__position-settings" role="group" aria-label={text.panelPosition}>
                            <span className="control-panel__heading">{text.panelPosition}</span>
                            <SegmentedControl.Root
                                size="2"
                                value={desktopPreferences.position}
                                onValueChange={position => setDesktopPreferences(current => ({ ...current, position }))}
                            >
                                {desktopControlPositions.map(position => (
                                    <SegmentedControl.Item key={position} value={position}>
                                        {text.positions[position]}
                                    </SegmentedControl.Item>
                                ))}
                            </SegmentedControl.Root>
                        </div>
                        <div className="control-panel__mobile-status">
                            <RouteDataStatus />
                        </div>
                        {customizeDriverInfoToggle && (
                        <section id="control-driver-details" className="control-panel__driver-editor" aria-labelledby="control-driver-title">
                            <h2 id="control-driver-title" className="control-panel__heading">{text.driverDetails}</h2>
                            <div className="control-panel__driver-fields">
                                <DriverInfoInputGroup />
                            </div>
                        </section>
                )}
                    </section>

                    {isKmb && <section id="control-alerts-section" className="control-panel__section control-panel__section--alerts" aria-labelledby="control-alerts-title">
                        <h2 id="control-alerts-title" className="control-panel__heading">{text.alerts}</h2>
                        <ToggleButtonGroup includeBell={!isDesktop} />
                    </section>}

                </div>

                <div className="control-panel__desktop-actions">
                    {isKmb && isDesktop && (
                        <MonitorModeButton
                            mainMonitorMode={mainMonitorMode}
                            isMainMonitorWide={isMainMonitorWide}
                            onToggleMainMonitorStyle={onToggleMainMonitorStyle}
                            disabled={isCompartmentActive}
                        />
                    )}
                    {isDesktop && onToggleRouteMap && (
                        <RouteMapButton
                            isRouteMapOpen={isRouteMapOpen}
                            onToggleRouteMap={onToggleRouteMap}
                        />
                    )}
                    {isKmb && isDesktop && onCompartmentVariantChange && (
                        <CompartmentSceneButton
                            compartmentVariant={compartmentVariant}
                            onCompartmentVariantChange={onCompartmentVariantChange}
                        />
                    )}
                    {isKmb && <StopBellButton />}
                    <div ref={settingsToggleRef}>
                        <ControlButton
                            icon={<Settings size={18} />}
                            label={text.settings}
                            accessibleLabel={hasActiveAlerts ? `${text.settings} · ${text.alertsActive}` : text.settings}
                            active={settingsOpen}
                            aria-expanded={settingsOpen}
                            aria-controls={settingsId}
                            onClick={() => setSettingsOpen(current => !current)}
                    />
                    </div>
                </div>

                <div className="control-panel__mobile-tabs" ref={mobileTabsRef}>
                    <ControlButton
                        icon={<Ratio size={18} />}
                        label={text.display}
                        active={mobileSection === 'display'}
                        aria-expanded={mobileSection === 'display'}
                        aria-controls="control-display-section"
                        onClick={() => toggleSection('display')}
                />
                    {isKmb && <ControlButton
                        icon={<Bell size={18} />}
                        label={hasActiveAlerts ? text.alertsActive : text.alerts}
                        active={mobileSection === 'alerts'}
                        aria-expanded={mobileSection === 'alerts'}
                        aria-controls="control-alerts-section"
                        onClick={() => toggleSection('alerts')}
                />}
                </div>
            </div>
        </div>
    )
})
