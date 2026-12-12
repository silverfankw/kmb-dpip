export const noticeConfig = {
    handrail: {
        variant: 'handrail',
        zh: '請緊握扶手',
        en: 'Please hold the handrail',
    },
    mindDoor: {
        variant: 'mind-door',
        zh: '車門正在關上',
        en: 'Door Closing',
    },
}

export const getNoticeConfig = (type) => noticeConfig[type] ?? noticeConfig.handrail
