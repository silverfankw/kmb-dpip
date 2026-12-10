import { memo } from 'react'
import { getNoticeConfig } from './noticeConfig'

export const HoldHandrailNotice = memo(function HoldHandrailNotice({
    containerOverrideStyle = "",
    zhNameOverrideStyle = "",
    enNameOverrideStyle = ""
}) {
    const config = getNoticeConfig('handrail')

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