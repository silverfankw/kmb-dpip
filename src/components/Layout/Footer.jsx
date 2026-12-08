import { Fragment, memo } from 'react'
import { useSelector } from 'react-redux'
import { Heading, Kbd, Text } from '@radix-ui/themes'
import { useWindowSize } from '@hooks'
import { RouteDataStatus } from './RouteDataStatus'
import { getFooterConfig } from '../sharedComponentConfig'
import '@styles/layout/appChrome.css'

const renderLines = (lines) => (
    Array.isArray(lines)
        ? lines.map((line, index) => (
            <Fragment key={line}>
                {index > 0 && <br />}
                {line}
            </Fragment>
        ))
        : lines
)

export const Footer = memo(function Footer({ uiMode = 'night' }) {
    const { isDesktop } = useWindowSize()
    const language = useSelector(state => state.userPreference.language)
    const text = getFooterConfig(language)

    const shortcutsSection = (
        <>
            <Heading as="h2" size="2" weight="medium">{text.keyboardShortcutLabel}</Heading>
            <ul className="app-footer__shortcuts">
                {text.shortcuts.map(({ keys, label }) => (
                    <li key={label}>
                        {keys.map(key => <Kbd key={key} size="2">{key}</Kbd>)}
                        <Text as="span" size="2" color="gray">{label}</Text>
                    </li>
                ))}
            </ul>
        </>
    )

    const metaSection = (
        <div className="app-footer__meta">
            <Text as="p" size="1" color="gray">{renderLines(text.note)}</Text>
            <Text as="p" size="1" color="gray">{renderLines(text.legal)}</Text>
        </div>
    )

    return (
        <footer className="app-footer" data-theme={uiMode}>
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
