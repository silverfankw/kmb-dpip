export const STOP_DISPLAY_PHASE_DURATION_MS = 5000
export const STOP_DISPLAY_SPLIT_LEADING_DURATION_MS = 2000
export const STOP_DISPLAY_SPLIT_FINAL_DURATION_MS = 4000

/**
 * Returns the display duration for a stop-name stage:
 * - Single-stage stop names (no `>`): `singleStageDurationMs` (default 5s).
 * - Multi-stage stop names (with `>`): each leading stage before the last gets 2s,
 *   and the final stage gets 4s (e.g. `A>B` = 2s + 4s; `A>B>C` = 2s + 2s + 4s).
 */
export const getStopStageDurationMs = (
    stageIndex,
    stageCount,
    singleStageDurationMs = STOP_DISPLAY_PHASE_DURATION_MS
) => {
    if (stageCount <= 1) return singleStageDurationMs
    return stageIndex < stageCount - 1
        ? STOP_DISPLAY_SPLIT_LEADING_DURATION_MS
        : STOP_DISPLAY_SPLIT_FINAL_DURATION_MS
}

const SEPARATOR_PATTERN = /[|>]/

/**
 * Checks whether a stop name contains phase (`>`) or line-wrap (`|`) separators.
 */
export const hasStopNameSeparators = (text = '') =>
    SEPARATOR_PATTERN.test(String(text ?? ''))

/**
 * Flattens `>` and `|` separators for contexts that do not perform phase switching
 * or manual line-wrapping (auxiliary monitor, progress bars, route heading, map
 * popups, stop picker, etc.). Chinese removes separators (`''`), while English
 * replaces them with a single space (`' '`).
 */
export const flattenStopName = (text = '', language = 'en') => {
    const value = String(text ?? '')
    const replacement = language === 'zh' ? '' : ' '
    return value
        .replace(/\s*[|>]\s*/g, replacement)
        .replace(/\s{2,}/g, ' ')
        .trim()
}

/**
 * Splits a stop name by `>` into display phases, and splits each phase by `|`
 * into explicit wrapped lines.
 */
export const parseStopNamePhases = (text = '') => {
    const raw = String(text ?? '').trim()
    if (!raw) return []

    return raw
        .split('>')
        .map(stage => stage.trim())
        .filter(Boolean)
        .map(stage => {
            const lines = stage
                .split('|')
                .map(line => line.trim())
                .filter(Boolean)
            return {
                raw: stage,
                lines,
                displayText: lines.join('\n'),
                hasLineWrap: lines.length > 1,
            }
        })
        .filter(phase => phase.lines.length > 0)
}

/**
 * Returns the raw separator-bearing Chinese text for a stop, falling back to `zh`.
 */
export const getStopRawZh = (stop) =>
    String(stop?.rawZh ?? stop?.zh ?? '').trim()

/**
 * Returns the raw separator-bearing English text for a stop, preferring `rawEn`,
 * then `en` (when it carries separators), then legacy `stop_name_wrap_en`, then `en`.
 */
export const getStopRawEn = (stop) => {
    if (!stop) return ''
    if (typeof stop.rawEn === 'string' && stop.rawEn.trim()) return stop.rawEn.trim()
    const en = typeof stop.en === 'string' ? stop.en.trim() : ''
    if (hasStopNameSeparators(en)) return en
    const legacyWrap = typeof stop.stop_name_wrap_en === 'string' ? stop.stop_name_wrap_en.trim() : ''
    return legacyWrap || en
}

/**
 * Builds a deterministic synchronization key shared between MainStopNameDisplay
 * and the 3D LED dot-matrix monitor so both stay locked to the exact same 6s clock.
 */
export const buildStopDisplaySyncKey = ({ routeKey = '', stopIndex = 0, zhRaw = '', enRaw = '' } = {}) =>
    `${routeKey}|${stopIndex}|${zhRaw}|${enRaw}`

const sharedCycleClock = {
    key: '',
    originMs: 0,
}

/**
 * Returns a shared cycle start timestamp for `syncKey`. The first consumer for a
 * given stop records `nowMs`, and all other consumers (e.g. MainStopNameDisplay and
 * the lower/upper-deck LED dot-matrix) inherit the exact same origin timestamp.
 */
export const getSharedStopCycleOrigin = (syncKey, nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now())) => {
    const normalizedKey = String(syncKey ?? '')
    if (sharedCycleClock.key !== normalizedKey) {
        sharedCycleClock.key = normalizedKey
        sharedCycleClock.originMs = nowMs
    }
    return sharedCycleClock.originMs
}

export const resetSharedStopCycleOrigin = () => {
    sharedCycleClock.key = ''
    sharedCycleClock.originMs = 0
}

/**
 * Resolves the active language (`'zh'` or `'en'`), sub-phase index, display text,
 * and remaining time until the next transition boundary at `elapsedMs`.
 *
 * Single-phase names (no `>`) display for 5s (`STOP_DISPLAY_PHASE_DURATION_MS`).
 * Multi-phase names separated by `>` give 2s to each leading phase before the last
 * and 4s to the final phase (e.g. `A>B` -> 2s, 4s; `A>B>C` -> 2s, 2s, 4s).
 */
export const resolveStopLanguagePhaseState = (
    zhRaw = '',
    enRaw = '',
    elapsedMs = 0,
    phaseDurationMs = STOP_DISPLAY_PHASE_DURATION_MS
) => {
    const zhPhases = parseStopNamePhases(zhRaw)
    const enPhases = parseStopNamePhases(enRaw)

    const timeline = []
    if (zhPhases.length > 0) {
        zhPhases.forEach((phase, phaseIndex) => {
            timeline.push({
                language: 'zh',
                phaseIndex,
                phaseCount: zhPhases.length,
                phase,
                durationMs: getStopStageDurationMs(phaseIndex, zhPhases.length, phaseDurationMs),
            })
        })
    }
    if (enPhases.length > 0) {
        enPhases.forEach((phase, phaseIndex) => {
            timeline.push({
                language: 'en',
                phaseIndex,
                phaseCount: enPhases.length,
                phase,
                durationMs: getStopStageDurationMs(phaseIndex, enPhases.length, phaseDurationMs),
            })
        })
    }

    if (timeline.length === 0) {
        return {
            language: 'zh',
            phaseIndex: 0,
            phaseCount: 0,
            phase: { raw: '', lines: [], displayText: '', hasLineWrap: false },
            phaseDurationMs,
            msUntilNext: phaseDurationMs,
        }
    }

    const totalCycleMs = timeline.reduce((sum, item) => sum + item.durationMs, 0)
    const safeElapsed = ((elapsedMs % totalCycleMs) + totalCycleMs) % totalCycleMs

    let acc = 0
    for (const item of timeline) {
        if (safeElapsed < acc + item.durationMs) {
            const subPhaseElapsed = safeElapsed - acc
            return {
                language: item.language,
                phaseIndex: item.phaseIndex,
                phaseCount: item.phaseCount,
                phase: item.phase,
                phaseDurationMs: item.durationMs,
                msUntilNext: Math.max(1, item.durationMs - subPhaseElapsed),
            }
        }
        acc += item.durationMs
    }

    const last = timeline[timeline.length - 1]
    return {
        language: last.language,
        phaseIndex: last.phaseIndex,
        phaseCount: last.phaseCount,
        phase: last.phase,
        phaseDurationMs: last.durationMs,
        msUntilNext: 1,
    }
}
