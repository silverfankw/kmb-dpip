import stringWidth from "string-width"

export const CURRENT_STOP_ENGLISH_CONFIG = {
    maxSingleLine: 7.2,
    minSingleLine: 5.0,
    singleLineMaxWidthRatio: 0.74,
    wrapped: 5.2,
    wrappedMin: 4.0,
    wrappedStep: 0.4,
    fontSizePrecision: 100,
}

const CURRENT_STOP_FONT_CONFIG = {
    en: CURRENT_STOP_ENGLISH_CONFIG,
    zh: { min: 7, max: 13, shrinkThreshold: 10, scale: 0.6 },
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

const roundFontSize = (value) =>
    Math.round(value * CURRENT_STOP_ENGLISH_CONFIG.fontSizePrecision) /
    CURRENT_STOP_ENGLISH_CONFIG.fontSizePrecision

const getCurrentStopFontSize = (visualLength, config) => {
    const preferredSize = clamp(
        config.max - Math.max(0, visualLength - config.shrinkThreshold) * config.scale,
        config.min,
        config.max
    )

    return `clamp(${config.min}cqw, ${preferredSize}cqw, ${config.max}cqw)`
}

const UPCOMING_CHINESE_FONT_CONFIG = {
    defaultSize: 9,
    longSize: 8.5,
    longThreshold: 20,
    longLetterSpacing: '0.01em',
}

const getUpcomingChineseStopStyle = (visualLength) => {
    const isLong = visualLength >= UPCOMING_CHINESE_FONT_CONFIG.longThreshold
    return {
        fontSize: `${isLong ? UPCOMING_CHINESE_FONT_CONFIG.longSize : UPCOMING_CHINESE_FONT_CONFIG.defaultSize}cqw`,
        ...(isLong && { letterSpacing: UPCOMING_CHINESE_FONT_CONFIG.longLetterSpacing }),
    }
}

// Unified KMB current-stop English sizing and wrapping rule (with .aux-current-stop__english--wrapped at 72% width):
// 1. Measure single-line width at maxSingleLine (7.2cqw).
// 2. Keep 7.2cqw whenever the text fits inside 74% of the current-stop width
//    (e.g. THE ZENITH, SUMMIT COURT, ADMIRALTY STATION, TAI LAM TUNNEL BBI, THREE PACIFIC PLACE).
// 3. Scale single-line font size smoothly down to minSingleLine (5.0cqw) to stay within 74% width
//    (e.g. METRO HARBOURVIEW, CAUSEWAY BAY (TIN HAU), E. TSIM SHA TSUI STATION, ANDERSON BUS TERMINUS,
//    WONG TAI SIN POLICE STATION, TSIM SHA TSUI POLICE STATION).
// 4. Wrap to 2 lines at 5.2cqw inside 72% width once fitting 74% would require < 5.0cqw
//    (e.g. FUNG SHUE WO SPORTS CENTRE, TSIM SHA TSUI BBI MIDDLE ROAD), stepping down only if 3+ lines overflow.
export const getCurrentStopEnglishMeasurementStyle = (stopName = "") => {
    if (!stopName) return {}

    return { fontSize: `${CURRENT_STOP_ENGLISH_CONFIG.maxSingleLine}cqw` }
}

export const resolveCurrentStopEnglishLayout = (measuredWidth, availableWidth) => {
    const { maxSingleLine, minSingleLine, singleLineMaxWidthRatio, wrapped } = CURRENT_STOP_ENGLISH_CONFIG

    if (
        !Number.isFinite(measuredWidth) ||
        !Number.isFinite(availableWidth) ||
        measuredWidth <= 0 ||
        availableWidth <= 0
    ) {
        return { willWrap: false, fontSize: maxSingleLine }
    }

    const singleLineTargetWidth = availableWidth * singleLineMaxWidthRatio
    if (measuredWidth <= singleLineTargetWidth + 0.5) {
        return { willWrap: false, fontSize: maxSingleLine }
    }

    const fittedSingleLineSize = maxSingleLine * (singleLineTargetWidth / measuredWidth)
    if (fittedSingleLineSize + 1e-4 >= minSingleLine) {
        return {
            willWrap: false,
            fontSize: clamp(roundFontSize(fittedSingleLineSize), minSingleLine, maxSingleLine),
        }
    }

    return { willWrap: true, fontSize: wrapped }
}

export const getNextSmallerWrappedFontSize = (currentFontSize) => {
    const { wrappedMin, wrappedStep } = CURRENT_STOP_ENGLISH_CONFIG
    const nextSize = roundFontSize(currentFontSize - wrappedStep)
    return nextSize >= wrappedMin ? nextSize : null
}

export const getStopNameStyle = (stopName = "", lang = "en", willWrap = false, fontSize = null) => {
    if (!stopName) return {}

    const config = CURRENT_STOP_FONT_CONFIG[lang]
    if (!config) return {}

    if (lang === 'en') {
        const resolvedSize = typeof fontSize === 'number' && Number.isFinite(fontSize)
            ? fontSize
            : (willWrap ? config.wrapped : config.maxSingleLine)
        return { fontSize: `${resolvedSize}cqw` }
    }

    return { fontSize: getCurrentStopFontSize(stringWidth(stopName), config) }
}

export const getUpcomingStopNameStyle = (text, lang) => {
    if (!text) return {}

    if (lang === 'zh') {
        return getUpcomingChineseStopStyle(stringWidth(text))
    }

    return {}
}
