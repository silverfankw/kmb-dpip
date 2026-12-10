import { memo } from 'react'
import { shallowEqual, useSelector, useDispatch } from 'react-redux'
import { Bell, BellRing, DoorOpen, Hand } from 'lucide-react'
import { getAppTextConfig } from '@components/sharedComponentConfig'
import { setStopPressed, setShowHandrailAndMindDoorNotice } from '@store/userPreferenceSlice'
import { ControlButton } from './ControlButton'
import { getControlPanelText } from './controlPanelConfig'

export const StopBellButton = memo(function StopBellButton({ tile = false, compact = false }) {
    const { stopPressed, language } = useSelector(state => ({
        stopPressed: state.userPreference.stopPressed,
        language: state.userPreference.language,
    }), shallowEqual)
    const appText = getAppTextConfig(language)
    const text = getControlPanelText(language)
    const dispatch = useDispatch()

    return (
        <ControlButton
            tile={tile}
            icon={stopPressed ? <BellRing size={18} /> : <Bell size={18} />}
            label={compact ? undefined : (stopPressed ? text.bellActive : text.bell)}
            accessibleLabel={stopPressed ? `${text.bellActive} · ${appText.releaseStop}` : appText.pressStop}
            tone="danger"
            pressed={stopPressed}
            onClick={() => dispatch(setStopPressed(!stopPressed))}
        />
    )
})

export const ToggleButtonGroup = memo(function ToggleButtonGroup({ includeBell = true }) {
    const { showHandrailNotice, showMindDoorNotice, language } = useSelector(state => ({
        showHandrailNotice: state.userPreference.showHandrailNotice,
        showMindDoorNotice: state.userPreference.showMindDoorNotice,
        language: state.userPreference.language,
    }), shallowEqual)
    const appText = getAppTextConfig(language)
    const text = getControlPanelText(language)
    const dispatch = useDispatch()

    return (
        <div className="control-panel__alerts">
            {includeBell && <StopBellButton tile />}
            <ControlButton
                tile
                icon={<Hand size={18} />}
                label={showHandrailNotice ? text.handrailActive : text.handrail}
                accessibleLabel={showHandrailNotice ? text.handrailActive : appText.handrailNotice}
                tone="notice"
                pressed={showHandrailNotice}
                onClick={() => dispatch(setShowHandrailAndMindDoorNotice({
                    showHandrailNotice: !showHandrailNotice,
                    showMindDoorNotice: false,
                }))}
            />
            <ControlButton
                tile
                icon={<DoorOpen size={18} />}
                label={showMindDoorNotice ? text.doorActive : text.door}
                accessibleLabel={showMindDoorNotice ? text.doorActive : appText.mindDoorNotice}
                tone="notice"
                pressed={showMindDoorNotice}
                onClick={() => dispatch(setShowHandrailAndMindDoorNotice({
                    showMindDoorNotice: !showMindDoorNotice,
                    showHandrailNotice: false,
                }))}
            />
        </div>
    )
})
