import { memo, useEffect, useId } from 'react'
import { shallowEqual, useDispatch, useSelector } from 'react-redux'
import { Button, DropdownMenu, IconButton } from '@radix-ui/themes'
import { BusFront, ChevronDown, Languages, Moon, Route, Sun } from 'lucide-react'
import { setLanguage, setUiMode } from '@store/userPreferenceSlice'
import { getAppTextConfig, getFooterConfig } from '../sharedComponentConfig'
import '@styles/layout/appChrome.css'

const companies = ['kmb', 'ctb']

export const AppToolbar = memo(function AppToolbar({
    company,
    onCompanyChange,
    children,
    routeStatus,
    isCustomRouteOpen = false,
    onToggleCustomRoute,
}) {
    const dispatch = useDispatch()
    const companyButtonId = useId()
    const { language, uiMode } = useSelector(state => ({
        language: state.userPreference.language,
        uiMode: state.userPreference.uiMode,
    }), shallowEqual)
    const text = getAppTextConfig(language)
    const footerText = getFooterConfig(language)
    const isLight = uiMode === 'light'

    useEffect(() => {
        const favicon = document.querySelector('link[rel="icon"]')
        favicon.href = `${import.meta.env.BASE_URL}${company === 'ctb' ? 'favicon-ctb.svg' : 'favicon.svg'}`
    }, [company])

    return (
        <header
            className={`app-toolbar${routeStatus ? ' app-toolbar--with-status' : ''}`}
            data-theme={uiMode}
            data-company={company}
        >
            <h1 className="app-toolbar__brand" aria-label={`${company.toUpperCase()} DPIP`}>
                <DropdownMenu.Root>
                    <DropdownMenu.Trigger>
                        <button
                            id={companyButtonId}
                            type="button"
                            className="app-toolbar__company-trigger"
                            aria-label={`${text.companyTabs}: ${text.companyNames[company]}`}
                        >
                            <span className="app-toolbar__brand-mark" aria-hidden="true">
                                <BusFront size={20} strokeWidth={2} />
                                <svg className="app-toolbar__stop-sign" viewBox="0 0 10 26" fill="none" focusable="false">
                                    <circle cx="5" cy="6" r="4" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M2 6h6M5 10v14M2 24h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                            </span>
                            <span className="app-toolbar__brand-copy">
                                <span className="app-toolbar__title">{company.toUpperCase()} <span>DPIP</span></span>
                                <span className="app-toolbar__subtitle">{text.appSubtitle}</span>
                            </span>
                            <ChevronDown className="app-toolbar__company-chevron" size={18} aria-hidden="true" />
                        </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content
                        align="start"
                        sideOffset={6}
                        variant="soft"
                        size="2"
                        style={{ minWidth: 196 }}
                        onKeyDown={event => {
                            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                                event.stopPropagation()
                            }
                        }}
                    >
                        <DropdownMenu.RadioGroup value={company} onValueChange={onCompanyChange}>
                            {companies.map(operator => (
                                <DropdownMenu.RadioItem key={operator} value={operator}>
                                    {text.companyNames[operator]}
                                </DropdownMenu.RadioItem>
                            ))}
                        </DropdownMenu.RadioGroup>
                    </DropdownMenu.Content>
                </DropdownMenu.Root>
            </h1>
            <div className="app-toolbar__search">{children}</div>
            {routeStatus && <div className="app-toolbar__status">{routeStatus}</div>}
            <div className="app-toolbar__actions" role="group" aria-label={text.preferences}>
                {onToggleCustomRoute && (
                    <Button
                        type="button"
                        variant={isCustomRouteOpen ? 'soft' : 'outline'}
                        color={isCustomRouteOpen ? 'sky' : 'gray'}
                        size="2"
                        className="app-chrome-button app-toolbar__action-button"
                        aria-label={isCustomRouteOpen ? text.backToSimulator : text.customRouteActionTooltip}
                        aria-pressed={isCustomRouteOpen}
                        title={isCustomRouteOpen ? text.backToSimulator : text.customRouteActionTooltip}
                        onClick={onToggleCustomRoute}
                    >
                        <Route size={17} aria-hidden="true" />
                        <span className="app-toolbar__action-label">{text.customRouteAction}</span>
                    </Button>
                )}
                <Button
                    type="button"
                    variant="outline"
                    color="gray"
                    size="2"
                    className="app-chrome-button app-toolbar__action-button"
                    aria-label={footerText.languageSwitchTooltip[language]}
                    title={footerText.languageSwitchTooltip[language]}
                    onClick={() => dispatch(setLanguage(language === 'en' ? 'zh' : 'en'))}
                >
                    <Languages size={17} aria-hidden="true" />
                    <span className="app-toolbar__action-label">{language === 'en' ? '繁中' : 'EN'}</span>
                </Button>
                <IconButton
                    type="button"
                    variant="outline"
                    color="gray"
                    size="2"
                    className="app-chrome-button app-toolbar__action-button"
                    aria-label={footerText.modeToggle[uiMode]}
                    title={footerText.modeToggle[uiMode]}
                    onClick={() => dispatch(setUiMode(isLight ? 'night' : 'light'))}
                >
                    {isLight ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
                </IconButton>
            </div>
        </header>
    )
})
