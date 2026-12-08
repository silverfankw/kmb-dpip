import { memo } from 'react'
import '@styles/layout/appChrome.css'

export const Background = memo(function Background({ uiMode = "night", company = "kmb" }) {
    return (
        <div
            aria-hidden="true"
            className="app-background"
            data-theme={uiMode}
            data-company={company}
        >
            <div className="app-background__canopy" />
            <div className="app-background__streaks" />
            <div className="app-background__bokeh" />
        </div>
    )
})
