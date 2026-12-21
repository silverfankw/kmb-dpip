import '@styles/auxiliaryPanel/auxiliaryDisplayPanel.css'
import { memo, useMemo } from 'react'
import { shallowEqual, useSelector } from 'react-redux'
import { flattenStopName } from '@utils'

import {
    HoldHandrailNotice,
    MindDoorNotice,
    CurrentStopNameDisplay,
    UpcomingStopNameDisplay,
    CurrentStopIndicator
} from '@components'

export const AuxiliaryDisplayPanel = memo(function AuxiliaryDisplayPanel({ monitorStyle, screenTarget }) {
    const { routeDetail, currentStopIndex } = useSelector(state => ({
        routeDetail: state.routeSelection.routeDetail,
        currentStopIndex: state.routeSelection.currentStopIndex,
    }), shallowEqual)
    const { showMindDoorNotice, showHandrailNotice } = useSelector(state => ({
        showMindDoorNotice: state.userPreference.showMindDoorNotice,
        showHandrailNotice: state.userPreference.showHandrailNotice,
    }), shallowEqual)

    const stops = routeDetail?.stops

    const currentStop = useMemo(() => ({
        stopZh: flattenStopName(stops?.[currentStopIndex]?.zh ?? '', 'zh'),
        stopEn: flattenStopName(stops?.[currentStopIndex]?.en ?? '', 'en'),
    }), [currentStopIndex, stops])

    const upcomingStops = useMemo(() => [1, 2].map(offset => ({
        key: offset,
        stopZh: flattenStopName(stops?.[currentStopIndex + offset]?.zh ?? '', 'zh'),
        stopEn: flattenStopName(stops?.[currentStopIndex + offset]?.en ?? '', 'en'),
    })), [currentStopIndex, stops])

    const currentStopContent = (
        <>
            <div className="aux-display-panel__indicator">
                <div className="aux-display-panel__indicator-icon">
                    <CurrentStopIndicator />
                </div>
            </div>
            <div className="aux-display-panel__current-stop">
                <CurrentStopNameDisplay
                    stopZh={currentStop.stopZh}
                    stopEn={currentStop.stopEn}
                />
            </div>
        </>
    )

    const upcomingStopsContent = (
        <>
            {upcomingStops.map(({ key, stopZh, stopEn }) => (
                <UpcomingStopNameDisplay
                    key={key}
                    stopZh={stopZh}
                    stopEn={stopEn}
                    isSecondUpcomingStop={key === 2}
                />
            ))}
        </>
    )

    return (
        <div
            ref={screenTarget}
            className={`aux-display-panel ${monitorStyle}`}
        >
            {showMindDoorNotice ? <MindDoorNotice /> : currentStopContent}
            {showHandrailNotice ? <HoldHandrailNotice /> : upcomingStopsContent}
        </div>
    )
})