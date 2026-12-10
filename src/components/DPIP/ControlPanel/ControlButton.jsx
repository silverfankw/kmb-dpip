import { memo } from 'react'
import { Button, Kbd, Tooltip } from '@radix-ui/themes'
import { useWindowSize } from '@hooks'

const toneProps = {
    neutral: { color: 'gray', variant: 'soft' },
    primary: { color: 'emerald', variant: 'solid' },
    secondary: { color: 'sky', variant: 'soft' },
    direction: { color: 'purple', variant: 'soft' },
    danger: { color: 'red', variant: 'soft' },
    notice: { color: 'amber', variant: 'soft' },
    display: { color: 'sky', variant: 'surface' },
}

export const ControlButton = memo(function ControlButton({
    icon, label, supportingText, accessibleLabel, tooltip, tone = 'neutral', tile = false,
    pressed, active = pressed, shortcut, shortcutLabel, disabled = false, ...props
}) {
    const { isMobile } = useWindowSize()
    const className = [
        'control-button',
        `control-button--${tone}`,
        tile && 'control-button--tile',
        !label && 'control-button--icon-only',
        active && 'control-button--active',
    ].filter(Boolean).join(' ')
    const description = tooltip || accessibleLabel || label
    const tooltipContent = shortcutLabel ? `${description} · ${shortcutLabel}` : description
    const { color, variant } = toneProps[tone] ?? toneProps.neutral

    const button = (
        <span className="control-button-wrap">
            <Button
                {...props}
                type="button"
                color={color}
                variant={active && tone === 'display' ? 'solid' : variant}
                size="2"
                className={className}
                disabled={disabled}
                aria-label={accessibleLabel || label}
                aria-pressed={pressed}
                aria-keyshortcuts={shortcut}
            >
                <span className="control-button__icon" aria-hidden="true">{icon}</span>
                {label && <span className="control-button__label">{label}</span>}
                {supportingText && <span className="control-button__supporting-text">{supportingText}</span>}
                {shortcutLabel && <Kbd size="1" className="control-button__shortcut" aria-hidden="true">{shortcutLabel}</Kbd>}
                {pressed !== undefined && <span className="control-button__indicator" aria-hidden="true" />}
            </Button>
        </span>
    )

    if (isMobile || !tooltipContent) return button

    return (
        <Tooltip content={tooltipContent}>
            {button}
        </Tooltip>
    )
})
