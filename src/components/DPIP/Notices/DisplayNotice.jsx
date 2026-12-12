import { memo } from 'react'
import '@styles/shared/notice.css'
import { getNoticeConfig } from './noticeConfig'

const DisplayNotice = memo(function DisplayNotice({
    type,
    containerOverrideStyle = '',
    zhNameOverrideStyle = '',
    enNameOverrideStyle = '',
}) {
    const config = getNoticeConfig(type)

    return (
        <div className={`display-notice display-notice--${config.variant}${containerOverrideStyle ? ` ${containerOverrideStyle}` : ''}`}>
            <div className={`display-notice__zh${zhNameOverrideStyle ? ` ${zhNameOverrideStyle}` : ''}`}>
                {config.zh}
            </div>
            <div className={`display-notice__en${enNameOverrideStyle ? ` ${enNameOverrideStyle}` : ''}`}>
                {config.en}
            </div>
        </div>
    )
})

export const HoldHandrailNotice = memo(function HoldHandrailNotice(props) {
    return <DisplayNotice type="handrail" {...props} />
})

export const MindDoorNotice = memo(function MindDoorNotice(props) {
    return <DisplayNotice type="mindDoor" {...props} />
})
