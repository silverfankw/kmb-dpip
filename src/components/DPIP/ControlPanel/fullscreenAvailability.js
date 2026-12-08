export const isLandscapeViewport = (width, height) => (
    Number.isFinite(width) && Number.isFinite(height) && width > height
)

const resolveFullscreenState = ({
    supportsFullscreen,
    isLandscape,
    isRouteSelected,
    isWideBlocked = false,
    messages,
}) => {
    if (!supportsFullscreen) {
        return { disabled: true, reason: messages.unsupported, supportingText: undefined }
    }

    if (!isLandscape) {
        return {
            disabled: true,
            reason: messages.landscapeOnly,
            supportingText: messages.landscapeOnly,
        }
    }

    if (isWideBlocked) {
        return {
            disabled: true,
            reason: messages.wideDisabled,
            supportingText: messages.wideDisabled,
        }
    }

    if (!isRouteSelected) {
        return { disabled: true, reason: messages.routeRequired, supportingText: undefined }
    }

    return { disabled: false, reason: undefined, supportingText: undefined }
}

export const getFullscreenAvailability = ({
    supportsFullscreen,
    isLandscape,
    isRouteSelected,
    isMainMonitorWide = false,
    messages,
}) => ({
    main: resolveFullscreenState({
        supportsFullscreen,
        isLandscape,
        isRouteSelected,
        isWideBlocked: isMainMonitorWide,
        messages,
    }),
    auxiliary: resolveFullscreenState({
        supportsFullscreen,
        isLandscape,
        isRouteSelected,
        isWideBlocked: false,
        messages,
    }),
})
