import { Theme } from '@radix-ui/themes'
import { useSelector } from 'react-redux'

export const radixThemeConfig = {
    accentColor: 'sky',
    grayColor: 'slate',
    radius: 'large',
    panelBackground: 'translucent',
    hasBackground: false,
}

export const AppThemeProvider = ({ children }) => {
    const uiMode = useSelector(state => state.userPreference.uiMode)

    return (
        <Theme
            {...radixThemeConfig}
            appearance={uiMode === 'light' ? 'light' : 'dark'}
        >
            {children}
        </Theme>
    )
}
