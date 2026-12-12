import stringWidth from "string-width"

const CURRENT_STOP_FONT_CONFIG = {
    en: {
        singleLine: 7.2,
        compactSingleLine: 6.4,
        compactShrinkAt: 15,
        compactShrinkStep: 0.325,
        mediumSingleLine: 6,
        minSingleLine: 4.6,
        mediumAt: 20,
        mediumShrinkStep: 0.2,
        wrapped: 5,
    },
    zh: { min: 7, max: 13, shrinkThreshold: 10, scale: 0.6 },
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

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

const getCurrentStopEnglishSingleLineSize = (stopName = "", compact = false) => {
    const config = CURRENT_STOP_FONT_CONFIG.en
    const characterCount = Array.from(stopName).length

    if (compact) {
        return clamp(
            config.compactSingleLine - Math.max(0, characterCount - config.compactShrinkAt) * config.compactShrinkStep,
            config.minSingleLine,
            config.compactSingleLine
        )
    }

    if (characterCount >= config.mediumAt) {
        return clamp(
            config.mediumSingleLine - (characterCount - config.mediumAt) * config.mediumShrinkStep,
            config.minSingleLine,
            config.mediumSingleLine
        )
    }

    return config.singleLine
}

export const getCurrentStopEnglishMeasurementStyle = (stopName = "") => {
    if (!stopName) return {}

    const characterCount = Array.from(stopName).length
    // Keep the original wrap thresholds independent of single-line font adjustments.
    const fontSize = characterCount >= 20 && characterCount <= 27 ? 6 : 7.2
    return { fontSize: `${fontSize}cqw` }
}

export const hasMaximumCurrentChineseFont = (stopName = "") =>
    stringWidth(stopName) <= CURRENT_STOP_FONT_CONFIG.zh.shrinkThreshold

export const getStopNameStyle = (stopName = "", lang = "en", willWrap = false, compact = false) => {
    if (!stopName) return {}

    const visualLength = stringWidth(stopName)
    const config = CURRENT_STOP_FONT_CONFIG[lang]
    if (!config) return {}

    if (lang === 'en') {
        const singleLineSize = getCurrentStopEnglishSingleLineSize(stopName, compact)
        const wrappedSize = compact ? config.wrapped - 0.15 : config.wrapped
        return { fontSize: `${willWrap ? wrappedSize : singleLineSize}cqw` }
    }

    return { fontSize: getCurrentStopFontSize(visualLength, config) }
}

export const getUpcomingStopNameStyle = (text, lang) => {
    if (!text) return {}

    if (lang === 'zh') {
        return getUpcomingChineseStopStyle(stringWidth(text))
    }

    return {}
}
