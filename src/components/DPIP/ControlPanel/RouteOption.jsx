import "@styles/routeSearch/routeOption.css"
import { memo } from 'react'
import { Badge, Separator } from '@radix-ui/themes'
import { useSelector } from 'react-redux'
import { useWindowSize, useRouteTypeStyle } from "@hooks"
import { getAppTextConfig } from '@components/sharedComponentConfig'
import { getDirectionSeparator } from "@utils"

const ItemSeparator = () => (
    <Separator orientation="vertical" className="route-option__separator" aria-hidden="true" />
)

const selectedBadgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '26px',
    width: '50px',
    borderRadius: '4px',
}

export const RouteNumber = memo(function RouteNumber({ route, isSpecial, isCancelled, isCustom, componentType, operator = 'kmb', isMobile: isMobileProp, getRouteStyle: getRouteStyleProp }) {
    const language = useSelector(state => state.userPreference.language)
    const { isMobile: responsiveIsMobile } = useWindowSize()
    const responsiveRouteStyle = useRouteTypeStyle(operator)
    const isMobile = isMobileProp ?? responsiveIsMobile
    const getRouteStyle = getRouteStyleProp ?? responsiveRouteStyle
    const appText = getAppTextConfig(language)

    const routeBadgeStyle = {
        ...getRouteStyle(route),
        ...(componentType === 'SingleValue' && selectedBadgeStyle),
        fontSize: isMobile ? '15px' : '17px',
    }

    return (
        <div
            className="route-option__label"
            data-option={componentType === 'Option'}
            data-mobile={isMobile}
        >
            <span style={routeBadgeStyle}>{route}</span>
            {isCustom && (
                <Badge size="1" variant="soft" color="sky" className="route-option__custom">
                    {appText.customRouteTag}
                </Badge>
            )}
            {isSpecial && (
                <Badge size="1" variant="soft" color="amber" className="route-option__special-trip">
                    {appText.specialTrip}
                </Badge>
            )}
            {isCancelled && (
                <Badge size="1" variant="solid" color="red" className="route-option__cancelled">
                    {appText.cancelledRoute}
                </Badge>
            )}
        </div>
    )
})

export const RouteDetails = memo(function RouteDetails({ origin, destination, remark, singleLine = false }) {
    const language = useSelector(state => state.userPreference.language)

    return (
        <>
            <ItemSeparator />
            <div className={`route-option__details${singleLine ? ' route-option__details--single-line' : ''}`}>
                <div className="route-option__journey">
                    <span className="route-option__origin">{origin}</span>
                    <span className="route-option__to">{getDirectionSeparator(language)}</span>
                    <span className="route-option__destination">{destination}</span>
                </div>
                {remark && (
                    <div className="route-option__remark">{remark}</div>
                )}
            </div>
        </>
    )
})