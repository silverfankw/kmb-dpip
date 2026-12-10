import { memo } from 'react'
import { getNoticeConfig } from './noticeConfig'

export const MindDoorNotice = memo(function MindDoorNotice({
    containerOverrideStyle = "",
    zhNameOverrideStyle = "",
    enNameOverrideStyle = ""
}) {
    const config = getNoticeConfig('mindDoor')

    return (
        <div className={`${config.container} ${containerOverrideStyle}`}>
            <div className={`${config.textZh} ${zhNameOverrideStyle}`}>
                {config.zh}
            </div>
            <div className={`${config.textEn} ${enNameOverrideStyle}`}>
                {config.en}
            </div>
        </div>
    )
})