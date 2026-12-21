import { Fragment, memo, useLayoutEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { Heading, Kbd, Text } from '@radix-ui/themes'
import { useWindowSize } from '@hooks'
import { RouteDataStatus } from './RouteDataStatus'
import { getFooterConfig } from '../sharedComponentConfig'
import '@styles/layout/appChrome.css'

const renderLines = (lines, inline = false) => (
    Array.isArray(lines)
        ? lines.map((line, index) => (
            <Fragment key={line}>
                {index > 0 && (inline ? ' ' : <br />)}
                {line}
            </Fragment>
        ))
        : lines
)

const renderShortcutIcon = (icon) => {
    if (icon === 'scroll') {
        return (
            <svg
                className="app-footer__mouse-icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect x="4" y="2.5" width="9" height="15" rx="4.5" />
                <line x1="8.5" y1="6" x2="8.5" y2="9.2" />
                <path d="M16.5 6.5 L15 5 L13.5 6.5" />
                <path d="M16.5 13.5 L15 15 L13.5 13.5" />
                <line x1="15" y1="5.5" x2="15" y2="14.5" />
            </svg>
        )
    }
    if (icon === 'drag') {
        return (
            <svg
                className="app-footer__mouse-icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect x="5.5" y="3" width="9" height="14" rx="4.5" />
                <line x1="10" y1="3" x2="10" y2="8.5" />
                <line x1="5.5" y1="8.5" x2="14.5" y2="8.5" />
                <path d="M3.2 8.2 L1.5 10 L3.2 11.8" />
                <path d="M16.8 8.2 L18.5 10 L16.8 11.8" />
            </svg>
        )
    }
    return null
}

export const Footer = memo(function Footer({ uiMode = 'night' }) {
    const footerRef = useRef(null)
    const { isDesktop } = useWindowSize()
    const language = useSelector(state => state.userPreference.language)
    const text = getFooterConfig(language)

    useLayoutEffect(() => {
        const footer = footerRef.current
        const layout = footer?.closest('.app-layout')
        if (!footer || !layout) return
        let lastHeight = ''
        let pendingFrame = null
        const updateHeight = () => {
            const height = `${Math.ceil(footer.getBoundingClientRect().height)}px`
            if (height === lastHeight) return
            lastHeight = height
            layout.style.setProperty('--desktop-footer-height', height)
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
        observer.observe(footer)
        return () => {
            observer.disconnect()
            if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
            layout.style.removeProperty('--desktop-footer-height')
        }
    }, [])

    const shortcutsSection = (
        <>
            <Heading as="h2" size={isDesktop ? '1' : '2'} weight="medium">{text.keyboardShortcutLabel}</Heading>
            <ul className="app-footer__shortcuts">
                {text.shortcuts.map(({ keys, icon, label }) => (
                    <li key={label}>
                        {keys?.map(key => <Kbd key={key} size={isDesktop ? '1' : '2'}>{key}</Kbd>)}
                        {icon && (
                            <Kbd size={isDesktop ? '1' : '2'} className="app-footer__icon-kbd">
                                {renderShortcutIcon(icon)}
                            </Kbd>
                        )}
                        <Text as="span" size={isDesktop ? '1' : '2'} color="gray">{label}</Text>
                    </li>
                ))}
            </ul>
        </>
    )

    const metaSection = (
        <div className="app-footer__meta">
            <Text as="p" size="1" color="gray">{renderLines(text.note, isDesktop)}</Text>
            <Text as="p" size="1" color="gray">{renderLines(text.legal, isDesktop)}</Text>
        </div>
    )

    return (
        <footer ref={footerRef} className="app-footer" data-theme={uiMode}>
            {isDesktop ? (
                <>
                    <div className="app-footer__help app-footer__help--static">
                        <div className="app-footer__help-content">
                            {shortcutsSection}
                        </div>
                    </div>
                    <RouteDataStatus />
                    {metaSection}
                </>
            ) : (
                <>
                    <details className="app-footer__help">
                        <summary>{text.helpLabel}</summary>
                        <div className="app-footer__help-content">
                            {shortcutsSection}
                            {metaSection}
                        </div>
                    </details>
                    <RouteDataStatus />
                </>
            )}
        </footer>
    )
})
