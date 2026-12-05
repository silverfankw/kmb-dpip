import { useSelector, useDispatch } from 'react-redux'
import { getAppTextConfig } from '@components/sharedComponentConfig'
import {
    changeBoundThunk,
    selectIsPrevStopAvailable,
    selectIsNextStopAvailable,
    selectIsBoundSwitchable,
    toPrevStop,
    toNextStop,
    resetToFirstStop,
} from '@store/routeSelectionSlice'
import { ArrowLeft, ArrowLeftRight, ArrowRight, RotateCcw } from 'lucide-react'
import { ControlButton } from './ControlButton'
import { getControlPanelText } from './controlPanelConfig'

export const NavButtonGroup = ({ navigation, compact = false }) => {
    const dispatch = useDispatch()
    const isFirstStop = useSelector(state => state.routeSelection.currentStopIndex === 0)
    const isUserSelectedRoute = useSelector(state => state.routeSelection.isUserSelectedRoute)
    const isPrevStopAvailable = useSelector(selectIsPrevStopAvailable)
    const isNextStopAvailable = useSelector(selectIsNextStopAvailable)
    const isBoundSwitchable = useSelector(selectIsBoundSwitchable)
    const language = useSelector(state => state.userPreference.language)
    const appText = getAppTextConfig(language)
    const text = getControlPanelText(language)

    return (
        <div className={`control-panel__navigation${compact ? ' control-panel__navigation--compact' : ''}`}>
            <div className="control-panel__step-actions">
            <ControlButton
                icon={<ArrowLeft size={18} />}
                label={text.previous}
                accessibleLabel={appText.prevStop}
                tone="secondary"
                disabled={navigation ? !navigation.canPrev : !isPrevStopAvailable}
                shortcut="ArrowLeft"
                shortcutLabel="←"
                onClick={navigation?.onPrev ?? (() => dispatch(toPrevStop()))}
            />
            <ControlButton
                icon={<ArrowRight size={18} />}
                label={text.next}
                accessibleLabel={appText.nextStop}
                tone="primary"
                data-emphasis="next"
                disabled={navigation ? !navigation.canNext : !isNextStopAvailable}
                shortcut="ArrowRight"
                shortcutLabel="→"
                onClick={navigation?.onNext ?? (() => dispatch(toNextStop()))}
            />
            </div>
            <div className="control-panel__route-actions" role="group" aria-label={text.routeActions}>
            <ControlButton
                icon={<ArrowLeftRight size={18} />}
                label={compact ? undefined : text.switchDirection}
                accessibleLabel={appText.switchDirection}
                tone="direction"
                disabled={navigation ? !navigation.canSwitchDirection : !isBoundSwitchable}
                shortcut="End"
                shortcutLabel="End"
                onClick={navigation?.onSwitchDirection ?? (() => dispatch(changeBoundThunk()))}
            />
            <ControlButton
                icon={<RotateCcw size={18} />}
                label={compact ? undefined : text.reset}
                accessibleLabel={appText.resetToFirstStop}
                disabled={navigation ? !navigation.canReset : !isUserSelectedRoute || isFirstStop}
                shortcut="Home"
                shortcutLabel="Home"
                onClick={navigation?.onReset ?? (() => dispatch(resetToFirstStop()))}
            />
            </div>
        </div>
    )
}
