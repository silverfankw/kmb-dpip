import { memo, useCallback, useEffect, useState } from 'react'
import { shallowEqual, useSelector, useDispatch } from 'react-redux'
import { Button, DropdownMenu, Text, Tooltip } from '@radix-ui/themes'
import { Box, Expand, IdCard, Map as MapIcon, Maximize, Ratio, Shrink } from 'lucide-react'
import {
    COMPARTMENT_VARIANTS,
    DEFAULT_COMPARTMENT_VARIANT,
} from '@components/BusCompartment/busCompartmentProjection'
import { getAppTextConfig } from '@components/sharedComponentConfig'
import { setCustomizeDriverInfoToggle } from '@store/userPreferenceSlice'
import { ControlButton } from './ControlButton'
import { getControlPanelText } from './controlPanelConfig'
import { getFullscreenAvailability, isLandscapeViewport } from './fullscreenAvailability'
import { useWindowSize } from '@hooks'

export const MonitorModeButton = memo(function MonitorModeButton({
    mainMonitorMode = 'normal',
    isMainMonitorWide,
    onToggleMainMonitorStyle,
    disabled = false,
    compact = false,
}) {
    const { isDesktop } = useWindowSize()
    const language = useSelector(state => state.userPreference.language)
    const appText = getAppTextConfig(language)
    const text = getControlPanelText(language)
    const iconSize = compact ? 16 : 18
    const actionIconSize = compact ? 12 : 14
    const effectiveMode = !disabled && isMainMonitorWide
        ? (mainMonitorMode === 'wide-flat' ? 'wide-flat' : 'wide-trapezoid')
        : 'normal'
    const isTrapezoid = effectiveMode === 'wide-trapezoid'
    const isFlatWide = effectiveMode === 'wide-flat'
    const desktopLabel = isTrapezoid ? text.normal : isFlatWide ? text.wideBulkhead : text.wide
    const mobileLabel = isTrapezoid ? text.returnToNormal : isFlatWide ? text.tryWideBulkhead : text.tryWide
    const supportingText = disabled
        ? text.wideDisabledIn3d
        : isTrapezoid
            ? text.wideBulkheadDescription
            : isFlatWide
                ? text.wideDescription
                : text.normalDescription
    const currentModeLabel = isTrapezoid
        ? appText.wideBulkheadDisplayMode
        : isFlatWide
            ? appText.wideDisplayMode
            : appText.normalDisplayMode

    return (
        <ControlButton
            tone="display"
            icon={
                <span className="inline-flex items-center gap-0.5">
                    <Ratio size={iconSize} />
                    {isTrapezoid ? <Shrink size={actionIconSize} /> : <Expand size={actionIconSize} />}
                </span>
            }
            label={compact ? undefined : (isDesktop ? desktopLabel : mobileLabel)}
            supportingText={compact || isDesktop ? undefined : supportingText}
            accessibleLabel={disabled ? `${appText.mainDisplayStyle} · ${text.wideDisabledIn3d}` : appText.mainDisplayStyle}
            tooltip={disabled ? text.wideDisabledIn3d : `${currentModeLabel} · ${appText.mainDisplayStyleTooltip}`}
            pressed={disabled ? false : isMainMonitorWide}
            disabled={disabled}
            onClick={disabled ? undefined : onToggleMainMonitorStyle}
        />
    )
})

export const RouteMapButton = memo(function RouteMapButton({ isRouteMapOpen = false, onToggleRouteMap, tile = false }) {
    const language = useSelector(state => state.userPreference.language)
    const appText = getAppTextConfig(language)

    return (
        <ControlButton
            tile={tile}
            icon={<MapIcon size={18} />}
            label={appText.routeMapAction}
            accessibleLabel={appText.routeMapActionTooltip}
            tooltip={appText.routeMapActionTooltip}
            active={isRouteMapOpen}
            pressed={isRouteMapOpen}
            onClick={onToggleRouteMap}
        />
    )
})

export const CompartmentSceneButton = memo(function CompartmentSceneButton({
    compartmentVariant = DEFAULT_COMPARTMENT_VARIANT,
    onCompartmentVariantChange,
    tile = false,
}) {
    const { isMobile } = useWindowSize()
    const language = useSelector(state => state.userPreference.language)
    const appText = getAppTextConfig(language)
    const isActive = compartmentVariant !== 'off'
    const buttonLabel = isActive
        ? appText.compartmentVariantsShort[compartmentVariant]
        : appText.compartmentAction
    const tooltipText = `${appText.compartmentActionTooltip} · ${appText.compartmentVariants[compartmentVariant]}`

    const triggerButton = (
        <Button
            type="button"
            color={isActive ? 'red' : 'gray'}
            variant="soft"
            size="2"
            className={[
                'control-button',
                isActive ? 'control-button--danger' : 'control-button--neutral',
                tile && 'control-button--tile',
                isActive && 'control-button--active',
            ].filter(Boolean).join(' ')}
            aria-label={tooltipText}
        >
            <span className="control-button__icon" aria-hidden="true">
                <Box size={18} />
            </span>
            <span className="control-button__label">{buttonLabel}</span>
            <span className="control-button__indicator" aria-hidden="true" />
        </Button>
    )

    return (
        <DropdownMenu.Root>
            <span className="control-button-wrap">
                {isMobile ? (
                    <DropdownMenu.Trigger>{triggerButton}</DropdownMenu.Trigger>
                ) : (
                    <Tooltip content={tooltipText}>
                        <DropdownMenu.Trigger>{triggerButton}</DropdownMenu.Trigger>
                    </Tooltip>
                )}
            </span>
            <DropdownMenu.Content
                side="top"
                align={isMobile ? 'center' : 'end'}
                sideOffset={8}
                collisionPadding={12}
                variant="soft"
                size="2"
                onKeyDown={event => {
                    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                        event.stopPropagation()
                    }
                }}
            >
                <DropdownMenu.RadioGroup
                    value={compartmentVariant}
                    onValueChange={onCompartmentVariantChange}
                >
                    {COMPARTMENT_VARIANTS.map(variantKey => (
                        <DropdownMenu.RadioItem key={variantKey} value={variantKey}>
                            {appText.compartmentVariants[variantKey]}
                        </DropdownMenu.RadioItem>
                    ))}
                </DropdownMenu.RadioGroup>
            </DropdownMenu.Content>
        </DropdownMenu.Root>
    )
})

export const FuncButtonGroup = memo(function FuncButtonGroup({
    mainScreenTarget, secScreenTarget, mainMonitorMode = 'normal', isMainMonitorWide, onToggleMainMonitorStyle,
    includeMode = true,
    includeRouteMap = false,
    isRouteMapOpen = false,
    onToggleRouteMap,
    includeCompartment = false,
    compartmentVariant = DEFAULT_COMPARTMENT_VARIANT,
    onCompartmentVariantChange,
    includeAuxiliary = true, routeSelected,
}) {
    const { isDesktop, isLandscape } = useWindowSize()
    const isUserSelectedRoute = useSelector(state => state.routeSelection.isUserSelectedRoute)
    const { customizeDriverInfoToggle, language } = useSelector(state => ({
        customizeDriverInfoToggle: state.userPreference.customizeDriverInfoToggle,
        language: state.userPreference.language,
    }), shallowEqual)
    const appText = getAppTextConfig(language)
    const text = getControlPanelText(language)
    const dispatch = useDispatch()
    const [fullscreenFailed, setFullscreenFailed] = useState(false)
    const supportsFullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)
    const isRouteSelected = Boolean(routeSelected ?? isUserSelectedRoute)
    const { main: mainFullscreen, auxiliary: auxFullscreen } = getFullscreenAvailability({
        supportsFullscreen,
        isLandscape,
        isRouteSelected,
        isMainMonitorWide,
        messages: {
            unsupported: text.fullscreenUnsupported,
            landscapeOnly: text.fullscreenLandscapeOnly,
            wideDisabled: text.fullscreenWideDisabled,
            routeRequired: appText.fullscreenTooltip,
        },
    })

    const exitMonitorFullscreenIfNotLandscape = useCallback(() => {
        if (typeof document === 'undefined' || typeof window === 'undefined') return
        if (isLandscapeViewport(window.innerWidth, window.innerHeight)) return

        const activeElement = document.fullscreenElement
        const isMonitorFullscreen = Boolean(activeElement) && (
            activeElement === mainScreenTarget?.current ||
            activeElement === secScreenTarget?.current
        )
        if (isMonitorFullscreen && typeof document.exitFullscreen === 'function') {
            Promise.resolve(document.exitFullscreen()).catch(() => {})
        }
    }, [mainScreenTarget, secScreenTarget])

    useEffect(() => {
        if (!isLandscape) {
            exitMonitorFullscreenIfNotLandscape()
        }
    }, [isLandscape, exitMonitorFullscreenIfNotLandscape])

    useEffect(() => {
        if (typeof document === 'undefined') return
        document.addEventListener('fullscreenchange', exitMonitorFullscreenIfNotLandscape)
        return () => document.removeEventListener('fullscreenchange', exitMonitorFullscreenIfNotLandscape)
    }, [exitMonitorFullscreenIfNotLandscape])

    const openFullscreen = async (target, isDisabled) => {
        if (
            isDisabled ||
            !target?.current ||
            (typeof window !== 'undefined' && !isLandscapeViewport(window.innerWidth, window.innerHeight))
        ) {
            return
        }
        setFullscreenFailed(false)
        try {
            await target.current.requestFullscreen()
        } catch {
            setFullscreenFailed(true)
        }
    }

    return (
        <>
            <div className="control-panel__tools">
                {includeMode && (
                    <MonitorModeButton
                        mainMonitorMode={mainMonitorMode}
                        isMainMonitorWide={isMainMonitorWide}
                        onToggleMainMonitorStyle={onToggleMainMonitorStyle}
                        disabled={compartmentVariant !== 'off'}
                    />
                )}
                <ControlButton
                    tile
                    icon={<Maximize size={18} />}
                    label={isDesktop ? text.mainScreenShort : text.mainScreen}
                    supportingText={!isDesktop ? mainFullscreen.supportingText : undefined}
                    accessibleLabel={mainFullscreen.reason ? `${appText.fullscreenMain} · ${mainFullscreen.reason}` : appText.fullscreenMain}
                    tooltip={mainFullscreen.reason ?? appText.fullscreenMain}
                    disabled={mainFullscreen.disabled}
                    onClick={() => openFullscreen(mainScreenTarget, mainFullscreen.disabled)}
                />
                {includeAuxiliary && <ControlButton
                    tile
                    icon={<Maximize size={18} />}
                    label={isDesktop ? text.auxiliaryScreenShort : text.auxiliaryScreen}
                    supportingText={!isDesktop ? auxFullscreen.supportingText : undefined}
                    accessibleLabel={auxFullscreen.reason ? `${appText.fullscreenSec} · ${auxFullscreen.reason}` : appText.fullscreenSec}
                    tooltip={auxFullscreen.reason ?? appText.fullscreenSec}
                    disabled={auxFullscreen.disabled}
                    onClick={() => openFullscreen(secScreenTarget, auxFullscreen.disabled)}
                />}
                <ControlButton
                    tile
                    icon={<IdCard size={18} />}
                    label={text.driver}
                    accessibleLabel={appText.customizeDriverInfo}
                    tooltip={appText.driverInfoTooltip}
                    active={customizeDriverInfoToggle}
                    aria-expanded={customizeDriverInfoToggle}
                    aria-controls={customizeDriverInfoToggle ? 'control-driver-details' : undefined}
                    onClick={() => dispatch(setCustomizeDriverInfoToggle(!customizeDriverInfoToggle))}
                />
                {includeRouteMap && onToggleRouteMap && (
                    <RouteMapButton
                        tile
                        isRouteMapOpen={isRouteMapOpen}
                        onToggleRouteMap={onToggleRouteMap}
                    />
                )}
                {includeCompartment && onCompartmentVariantChange && (
                    <CompartmentSceneButton
                        tile
                        compartmentVariant={compartmentVariant}
                        onCompartmentVariantChange={onCompartmentVariantChange}
                    />
                )}
            </div>
            {fullscreenFailed && <Text as="p" size="1" color="red" className="control-panel__error" role="alert">{text.fullscreenError}</Text>}
        </>
    )
})
