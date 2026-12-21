import stringWidth from "string-width"
import {
    STOP_DISPLAY_PHASE_DURATION_MS,
    parseStopNamePhases,
} from '@utils/routeData/stopNameFormatters'

export const DISPLAY_STAGE_INTERVAL = 10000
export const HEADING_STAGE_INTERVAL = 4500
export const STOP_NAME_STAGE_DURATION_MS = STOP_DISPLAY_PHASE_DURATION_MS
export const STOP_PROGRESS_WINDOW_SIZE = 40
export const WIDE_STOP_PROGRESS_WINDOW_SIZE = 37
export const STOP_NAME_ZH_SAFE_WIDTH_RATIO = 0.985
export const STOP_NAME_EN_SAFE_SIZE_RATIO = 0.985
export const STOP_NAME_EN_WRAPPED_LINE_HEIGHT_BUDGET = 1.4

export const getStopNameStages = (text) =>
    parseStopNamePhases(text).map(phase => phase.displayText)

const DEFAULT_INLINE_STAGE = {
    safeWidthRatio: 1, maxScaleX: 1, minScaleY: 1, maxScaleY: 1,
}
const FIRST_STOP_INLINE_STAGES = {
    1: { safeWidthRatio: 0.8, maxScaleX: 0.92, minScaleY: 0.8, maxScaleY: 0.92 },
    2: { safeWidthRatio: 0.95, maxScaleX: 1, minScaleY: 0.86, maxScaleY: 0.94 },
}

export const MOBILE_DESTINATION_ZH_FONT_SCALE = 0.66
export const MOBILE_DESTINATION_EN_FONT_SCALE = 1
export const MOBILE_FIRST_STOP_DESTINATION_EN_FONT_SCALE = 0.94
export const MOBILE_DESTINATION_EN_MAX_HEIGHT_RATIO = 0.54
export const MOBILE_FIRST_STOP_DESTINATION_EN_MAX_HEIGHT_RATIO = 0.58

export const getMobileInlineDestinationMaxSize = (
    stage,
    isFirstStop,
    destinationHeight,
    containerHeight = destinationHeight
) => {
    if (stage !== 2) return destinationHeight
    const maxHeightRatio = isFirstStop
        ? MOBILE_FIRST_STOP_DESTINATION_EN_MAX_HEIGHT_RATIO
        : MOBILE_DESTINATION_EN_MAX_HEIGHT_RATIO
    return Math.min(destinationHeight, containerHeight * maxHeightRatio)
}

export const getInlineStageConfig = (stage, isFirstStop) =>
    (isFirstStop && FIRST_STOP_INLINE_STAGES[stage]) || DEFAULT_INLINE_STAGE

export const getStopNameZhBaseFontSize = (text) => {
    const visualLength = stringWidth(text || "")
    return Math.max(10.25, Math.min(10.5, 13.5 - Math.max(visualLength - 6, 0) * 0.3))
}

export const getWideStopNameEnScaleX = (lineLength) =>
    Math.min(1, 18 / Math.max(1, lineLength))

export const getWideEnglishLines = (name = "") =>
    /\s/.test(name.trim()) ? getEnglishLines(name, 30) : [name]

export const getEnglishLines = (name, threshold = 36) => {
    if (!name || name.length <= threshold) return [name]

    const midpoint = Math.floor(name.length / 2)
    const spaces = [...name.matchAll(/\s+/g)]
    const splitIndex = spaces.length
        ? spaces.reduce((closest, space) =>
            Math.abs(space.index - midpoint) < Math.abs(closest.index - midpoint) ? space : closest
        ).index
        : midpoint

    return [name.slice(0, splitIndex).trimEnd(), name.slice(splitIndex).trimStart()]
}

export const getStopProgressPages = (stopCount, windowSize) => {
    const pages = []
    let start = 0

    do {
        const leadingCount = start > 0 ? 3 : 0
        const available = windowSize - leadingCount
        const trailingCount = stopCount - start > available ? 3 : 0
        const end = Math.min(stopCount, start + available - trailingCount)

        pages.push({ start, end, leadingCount, trailingCount })
        start = end
    } while (start < stopCount)

    return pages
}

export const getStopProgressPage = (stopCount, currentStopIndex, windowSize) =>
    getStopProgressPages(stopCount, windowSize).find(page => currentStopIndex < page.end || page.end === stopCount)
