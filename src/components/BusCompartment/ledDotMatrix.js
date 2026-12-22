import {
    STOP_DISPLAY_PHASE_DURATION_MS,
    STOP_DISPLAY_SPLIT_FINAL_DURATION_MS,
    STOP_DISPLAY_SPLIT_LEADING_DURATION_MS,
    getStopStageDurationMs,
    hasStopNameSeparators,
} from '../../utils/routeData/stopNameFormatters.js'
import { ASCII_8X16_FONT } from './ledChineseAsciiFont.js'

export const LED_MATRIX_COLS = 128
export const LED_MATRIX_ROWS = 16
export const LED_CELL_PX = 8
export const LED_BORDER_PAD_Y = 16 // Extra top/bottom spacing (1 unlit dot row + matte-black rim)
export const LED_CANVAS_WIDTH = LED_MATRIX_COLS * LED_CELL_PX
export const LED_CANVAS_HEIGHT = LED_MATRIX_ROWS * LED_CELL_PX + LED_BORDER_PAD_Y * 2

export const ENTER_START_OFFSET = 15
export const ENTER_MS_PER_ROW = 44
export const ENTER_DURATION_MS = ENTER_START_OFFSET * ENTER_MS_PER_ROW
export const PHASE_DURATION_MS = STOP_DISPLAY_PHASE_DURATION_MS
export const SPLIT_LEADING_PHASE_DURATION_MS = STOP_DISPLAY_SPLIT_LEADING_DURATION_MS
export const SPLIT_FINAL_PHASE_DURATION_MS = STOP_DISPLAY_SPLIT_FINAL_DURATION_MS

const SCROLL_HOLD_START_MS = 750
const SCROLL_HOLD_END_MS = 800
const SCROLL_MS_PER_COL = 34

const SINGLE_LINE_EN_TOP = 3
const CJK_INLINE_ASCII_TOP = 4
const TWO_LINE_EN_TOP_FIRST = 0
const TWO_LINE_EN_TOP_SECOND = 9

const DEFAULT_STOP_ZH = '歡迎乘坐九龍巴士'
const DEFAULT_STOP_EN = 'WELCOME ABOARD'
const DEFAULT_STOP_WRAP_EN = 'WELCOME ABOARD'

/**
 * Authentic 5×7 fixed-cell dot-matrix ASCII font (Hitachi HD44780 A00 / KMB lower-deck LED ROM)
 * rendered on a uniform 6-column pitch (5-dot glyph cell + 1-dot inter-character gap).
 * Supports single-line text (rows 3..9) and two-line `|`-wrapped text (rows 0..6 & 9..15).
 */
const makeGlyph = (rows, offsetY = 0) => ({
    offsetY,
    width: rows[0]?.length ?? 0,
    rows,
})

const ASCII_5X7_FONT = {
    ' ': makeGlyph([
        '.....',
        '.....',
        '.....',
        '.....',
        '.....',
        '.....',
        '.....',
    ]),
    A: makeGlyph([
        '..#..',
        '.#.#.',
        '#...#',
        '#...#',
        '#####',
        '#...#',
        '#...#',
    ]),
    B: makeGlyph([
        '####.',
        '#...#',
        '#...#',
        '####.',
        '#...#',
        '#...#',
        '####.',
    ]),
    C: makeGlyph([
        '.###.',
        '#...#',
        '#....',
        '#....',
        '#....',
        '#...#',
        '.###.',
    ]),
    D: makeGlyph([
        '###..',
        '#..#.',
        '#...#',
        '#...#',
        '#...#',
        '#..#.',
        '###..',
    ]),
    E: makeGlyph([
        '#####',
        '#....',
        '#....',
        '####.',
        '#....',
        '#....',
        '#####',
    ]),
    F: makeGlyph([
        '#####',
        '#....',
        '#....',
        '####.',
        '#....',
        '#....',
        '#....',
    ]),
    G: makeGlyph([
        '.###.',
        '#...#',
        '#....',
        '#....',
        '#.###',
        '#...#',
        '.###.',
    ]),
    H: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '#####',
        '#...#',
        '#...#',
        '#...#',
    ]),
    I: makeGlyph([
        '.###.',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '.###.',
    ]),
    J: makeGlyph([
        '..###',
        '...#.',
        '...#.',
        '...#.',
        '...#.',
        '#..#.',
        '.##..',
    ]),
    K: makeGlyph([
        '#...#',
        '#..#.',
        '#.#..',
        '##...',
        '#.#..',
        '#..#.',
        '#...#',
    ]),
    L: makeGlyph([
        '#....',
        '#....',
        '#....',
        '#....',
        '#....',
        '#....',
        '#####',
    ]),
    M: makeGlyph([
        '#...#',
        '##.##',
        '#.#.#',
        '#.#.#',
        '#...#',
        '#...#',
        '#...#',
    ]),
    N: makeGlyph([
        '#...#',
        '#...#',
        '##..#',
        '#.#.#',
        '#..##',
        '#...#',
        '#...#',
    ]),
    O: makeGlyph([
        '.###.',
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '.###.',
    ]),
    P: makeGlyph([
        '####.',
        '#...#',
        '#...#',
        '####.',
        '#....',
        '#....',
        '#....',
    ]),
    Q: makeGlyph([
        '.###.',
        '#...#',
        '#...#',
        '#...#',
        '#.#.#',
        '#..#.',
        '.##.#',
    ]),
    R: makeGlyph([
        '####.',
        '#...#',
        '#...#',
        '####.',
        '#.#..',
        '#..#.',
        '#...#',
    ]),
    S: makeGlyph([
        '.###.',
        '#...#',
        '#....',
        '.###.',
        '....#',
        '#...#',
        '.###.',
    ]),
    T: makeGlyph([
        '#####',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
    ]),
    U: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '.###.',
    ]),
    V: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '#...#',
        '.#.#.',
        '..#..',
    ]),
    W: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '#.#.#',
        '#.#.#',
        '##.##',
        '#...#',
    ]),
    X: makeGlyph([
        '#...#',
        '#...#',
        '.#.#.',
        '..#..',
        '.#.#.',
        '#...#',
        '#...#',
    ]),
    Y: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '.#.#.',
        '..#..',
        '..#..',
        '..#..',
    ]),
    Z: makeGlyph([
        '#####',
        '....#',
        '...#.',
        '..#..',
        '.#...',
        '#....',
        '#####',
    ]),
    a: makeGlyph([
        '.###.',
        '....#',
        '.####',
        '#...#',
        '.####',
    ], 2),
    b: makeGlyph([
        '#....',
        '#....',
        '#.##.',
        '##..#',
        '#...#',
        '#...#',
        '####.',
    ]),
    c: makeGlyph([
        '.###.',
        '#....',
        '#....',
        '#...#',
        '.###.',
    ], 2),
    d: makeGlyph([
        '....#',
        '....#',
        '.##.#',
        '#..##',
        '#...#',
        '#...#',
        '.####',
    ]),
    e: makeGlyph([
        '.###.',
        '#...#',
        '#####',
        '#....',
        '.###.',
    ], 2),
    f: makeGlyph([
        '..##.',
        '.#..#',
        '.#...',
        '###..',
        '.#...',
        '.#...',
        '.#...',
    ]),
    g: makeGlyph([
        '.####',
        '#...#',
        '#...#',
        '.####',
        '....#',
        '.###.',
    ], 2),
    h: makeGlyph([
        '#....',
        '#....',
        '#.##.',
        '##..#',
        '#...#',
        '#...#',
        '#...#',
    ]),
    i: makeGlyph([
        '..#..',
        '.....',
        '.##..',
        '..#..',
        '..#..',
        '..#..',
        '.###.',
    ]),
    j: makeGlyph([
        '...#.',
        '.....',
        '..##.',
        '...#.',
        '...#.',
        '...#.',
        '#..#.',
        '.##..',
    ]),
    k: makeGlyph([
        '#....',
        '#....',
        '#..#.',
        '#.#..',
        '##...',
        '#.#..',
        '#..#.',
    ]),
    l: makeGlyph([
        '.##..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '.###.',
    ]),
    m: makeGlyph([
        '##.#.',
        '#.#.#',
        '#.#.#',
        '#...#',
        '#...#',
    ], 2),
    n: makeGlyph([
        '####.',
        '#...#',
        '#...#',
        '#...#',
        '#...#',
    ], 2),
    o: makeGlyph([
        '.###.',
        '#...#',
        '#...#',
        '#...#',
        '.###.',
    ], 2),
    p: makeGlyph([
        '####.',
        '#...#',
        '#...#',
        '####.',
        '#....',
        '#....',
    ], 2),
    q: makeGlyph([
        '.##.#',
        '#..##',
        '#...#',
        '.####',
        '....#',
        '....#',
    ], 2),
    r: makeGlyph([
        '#.##.',
        '##..#',
        '#....',
        '#....',
        '#....',
    ], 2),
    s: makeGlyph([
        '.####',
        '#....',
        '.###.',
        '....#',
        '####.',
    ], 2),
    t: makeGlyph([
        '.#...',
        '.#...',
        '####.',
        '.#...',
        '.#...',
        '.#..#',
        '..##.',
    ]),
    u: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '#..##',
        '.##.#',
    ], 2),
    v: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '.#.#.',
        '..#..',
    ], 2),
    w: makeGlyph([
        '#...#',
        '#...#',
        '#.#.#',
        '#.#.#',
        '.#.#.',
    ], 2),
    x: makeGlyph([
        '#...#',
        '.#.#.',
        '..#..',
        '.#.#.',
        '#...#',
    ], 2),
    y: makeGlyph([
        '#...#',
        '#...#',
        '#...#',
        '.####',
        '....#',
        '.###.',
    ], 2),
    z: makeGlyph([
        '#####',
        '...#.',
        '..#..',
        '.#...',
        '#####',
    ], 2),
    '0': makeGlyph([
        '.###.',
        '#...#',
        '#..##',
        '#.#.#',
        '##..#',
        '#...#',
        '.###.',
    ]),
    '1': makeGlyph([
        '..#..',
        '.##..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '.###.',
    ]),
    '2': makeGlyph([
        '.###.',
        '#...#',
        '....#',
        '..##.',
        '.#...',
        '#....',
        '#####',
    ]),
    '3': makeGlyph([
        '.###.',
        '#...#',
        '....#',
        '..##.',
        '....#',
        '#...#',
        '.###.',
    ]),
    '4': makeGlyph([
        '...#.',
        '..##.',
        '.#.#.',
        '#..#.',
        '#####',
        '...#.',
        '...#.',
    ]),
    '5': makeGlyph([
        '#####',
        '#....',
        '####.',
        '....#',
        '....#',
        '#...#',
        '.###.',
    ]),
    '6': makeGlyph([
        '..##.',
        '.#...',
        '#....',
        '####.',
        '#...#',
        '#...#',
        '.###.',
    ]),
    '7': makeGlyph([
        '#####',
        '....#',
        '...#.',
        '..#..',
        '.#...',
        '.#...',
        '.#...',
    ]),
    '8': makeGlyph([
        '.###.',
        '#...#',
        '#...#',
        '.###.',
        '#...#',
        '#...#',
        '.###.',
    ]),
    '9': makeGlyph([
        '.###.',
        '#...#',
        '#...#',
        '.####',
        '....#',
        '...#.',
        '.##..',
    ]),
    '-': makeGlyph(['#####'], 3),
    '~': makeGlyph(['.#...', '#.#.#', '...#.'], 2),
    '.': makeGlyph(['.##..', '.##..'], 5),
    ',': makeGlyph(['..##.', '..#..', '.#...'], 4),
    ':': makeGlyph(['.##..', '.##..', '.....', '.##..', '.##..'], 1),
    "'": makeGlyph(['..#..', '..#..', '.#...'], 0),
    '"': makeGlyph(['.#.#.', '.#.#.', '.#.#.'], 0),
    '/': makeGlyph([
        '.....',
        '....#',
        '...#.',
        '..#..',
        '.#...',
        '#....',
        '.....',
    ]),
    '(': makeGlyph([
        '...#.',
        '..#..',
        '.#...',
        '.#...',
        '.#...',
        '..#..',
        '...#.',
    ]),
    ')': makeGlyph([
        '.#...',
        '..#..',
        '...#.',
        '...#.',
        '...#.',
        '..#..',
        '.#...',
    ]),
    '[': makeGlyph([
        '.###.',
        '.#...',
        '.#...',
        '.#...',
        '.#...',
        '.#...',
        '.###.',
    ]),
    ']': makeGlyph([
        '.###.',
        '...#.',
        '...#.',
        '...#.',
        '...#.',
        '...#.',
        '.###.',
    ]),
    '+': makeGlyph([
        '..#..',
        '..#..',
        '#####',
        '..#..',
        '..#..',
    ], 1),
    '&': makeGlyph([
        '.##..',
        '#..#.',
        '#.#..',
        '.#...',
        '#.#.#',
        '#..#.',
        '.##.#',
    ]),
    '!': makeGlyph([
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '..#..',
        '.....',
        '..#..',
    ]),
    '?': makeGlyph([
        '.###.',
        '#...#',
        '....#',
        '...#.',
        '..#..',
        '.....',
        '..#..',
    ]),
}

const FULLWIDTH_ASCII_ALIASES = {
    '（': '(',
    '）': ')',
    '／': '/',
    '－': '-',
    '—': '-',
    '–': '-',
    '：': ':',
    '，': ',',
    '、': ',',
    '．': '.',
    '・': '-',
    '·': '-',
    '　': ' ',
}

const cjkGlyphColumnsCache = new Map()
let cjkScratchCtx = null

const getCjkScratchContext = () => {
    if (cjkScratchCtx) return cjkScratchCtx
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 16
    canvas.height = 16
    cjkScratchCtx = canvas.getContext('2d', { willReadFrequently: true })
    return cjkScratchCtx
}

const createFallback16x16Columns = (char) => {
    const code = char.codePointAt(0) || 0x4e00
    const cols = new Uint16Array(14)
    for (let x = 0; x < 14; x++) {
        let colBits = 0
        for (let y = 1; y < 15; y++) {
            const border = y === 1 || y === 14 || x === 0 || x === 13
            const hash = ((code * 31 + y * 17 + x * 13) ^ (code >> (y % 7))) & 3
            if (border ? (x + y) % 2 === 0 : hash === 0) {
                colBits |= 1 << y
            }
        }
        cols[x] = colBits
    }
    return cols
}

/**
 * Rasterizes a Traditional Chinese / CJK character into a 16-dot-high column array,
 * trimming excess outer blank side-bearings so adjacent Chinese characters sit tightly
 * together with a crisp 1-dot gap.
 */
export const getCjk16DotColumns = (char) => {
    const cached = cjkGlyphColumnsCache.get(char)
    if (cached) return cached

    const ctx = getCjkScratchContext()
    if (!ctx) {
        const fallback = createFallback16x16Columns(char)
        cjkGlyphColumnsCache.set(char, fallback)
        return fallback
    }

    ctx.clearRect(0, 0, 16, 16)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '15px "MingLiU", "PMingLiU", "Microsoft JhengHei", "PingFang HK", "Noto Sans HK", sans-serif'
    ctx.fillText(char, 8, 8.5)

    const { data } = ctx.getImageData(0, 0, 16, 16)
    let maxAlpha = 0
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] > maxAlpha) maxAlpha = data[i]
    }

    const rawCols = new Uint16Array(16)
    if (maxAlpha > 0) {
        const cutoff = Math.max(58, Math.round(maxAlpha * 0.4))
        for (let x = 0; x < 16; x++) {
            let colBits = 0
            for (let y = 0; y < 16; y++) {
                if (data[(y * 16 + x) * 4 + 3] >= cutoff) {
                    colBits |= 1 << y
                }
            }
            rawCols[x] = colBits
        }
    }

    // Trim empty outer side-bearing columns so adjacent Chinese characters sit closer together
    let minX = 0
    let maxX = 15
    while (minX < maxX && rawCols[minX] === 0) minX++
    while (maxX > minX && rawCols[maxX] === 0) maxX--

    const trimmed = rawCols[minX] === 0
        ? new Uint16Array(8)
        : rawCols.slice(minX, maxX + 1)

    if (cjkGlyphColumnsCache.size > 1200) {
        const firstKey = cjkGlyphColumnsCache.keys().next().value
        cjkGlyphColumnsCache.delete(firstKey)
    }
    cjkGlyphColumnsCache.set(char, trimmed)
    return trimmed
}

/**
 * Compiles a single line of 5×7 fixed-cell English/ASCII text at vertical row `baseTop`
 * (or 16-dot CJK text paired with 8×16 tall bold half-width ASCII glyphs when `asciiFont === '8x16'`)
 * into a column-major strip.
 */
export const buildDotMatrixLineStrip = (text = '', { baseTop = SINGLE_LINE_EN_TOP, asciiFont = '5x7' } = {}) => {
    const raw = String(text ?? '').trim()
    if (!raw) {
        return { width: 0, columns: new Uint16Array(0) }
    }

    const chars = Array.from(raw)
    const useTallAscii = asciiFont === '8x16'
    const mappedChars = chars.map(ch => (
        useTallAscii && Object.hasOwn(ASCII_8X16_FONT, ch)
            ? ch
            : (Object.hasOwn(FULLWIDTH_ASCII_ALIASES, ch) ? FULLWIDTH_ASCII_ALIASES[ch] : ch)
    ))
    const hasCjk = mappedChars.some(ch => (ch.codePointAt(0) ?? 0) > 0x7f)
    const effectiveAsciiTop = useTallAscii
        ? 0
        : (hasCjk && baseTop === SINGLE_LINE_EN_TOP ? CJK_INLINE_ASCII_TOP : baseTop)
    const colMasks = []

    for (let idx = 0; idx < mappedChars.length; idx++) {
        const mappedChar = mappedChars[idx]
        const code = mappedChar.codePointAt(0) ?? 0
        const hasTallGlyph = useTallAscii && Object.hasOwn(ASCII_8X16_FONT, mappedChar)

        if (code <= 0x7f || hasTallGlyph) {
            if (!useTallAscii && hasCjk && mappedChar === ' ') {
                colMasks.push(0, 0)
                continue
            }
            const glyph = useTallAscii
                ? (ASCII_8X16_FONT[mappedChar]
                    ?? ASCII_8X16_FONT[mappedChar.toUpperCase()]
                    ?? ASCII_8X16_FONT['?'])
                : ((hasCjk && mappedChar === '-')
                    ? makeGlyph(['###'], 3)
                    : (ASCII_5X7_FONT[mappedChar]
                        ?? ASCII_5X7_FONT[mappedChar.toUpperCase()]
                        ?? ASCII_5X7_FONT['?']))
            const glyphTop = effectiveAsciiTop + glyph.offsetY
            for (let gx = 0; gx < glyph.width; gx++) {
                let colBits = 0
                for (let gy = 0; gy < glyph.rows.length; gy++) {
                    const targetRow = glyphTop + gy
                    if (targetRow >= 0 && targetRow < LED_MATRIX_ROWS && glyph.rows[gy][gx] === '#') {
                        colBits |= 1 << targetRow
                    }
                }
                colMasks.push(colBits)
            }
            if (idx < mappedChars.length - 1 && (useTallAscii || !hasCjk || mappedChars[idx + 1] !== ' ')) {
                colMasks.push(0)
            }
        } else {
            const cjkCols = getCjk16DotColumns(mappedChar)
            for (let gx = 0; gx < cjkCols.length; gx++) {
                colMasks.push(cjkCols[gx])
            }
            // Tight 1-dot gap between adjacent Chinese characters (skipped before compact CJK space)
            if (idx < mappedChars.length - 1 && (useTallAscii || mappedChars[idx + 1] !== ' ')) {
                colMasks.push(0)
            }
        }
    }

    return {
        width: colMasks.length,
        columns: Uint16Array.from(colMasks),
    }
}

/**
 * Compiles either a 1-line strip or a `|`-wrapped 2-line English strip (top line at rows 0..6,
 * bottom line at rows 9..15, each horizontally centered relative to the combined strip).
 */
export const buildDotMatrixStrip = (text = '', { asciiFont = '5x7' } = {}) => {
    const raw = String(text ?? '').trim()
    if (!raw) {
        return { width: 0, columns: new Uint16Array(0) }
    }

    if (!raw.includes('|')) {
        return buildDotMatrixLineStrip(raw, { baseTop: SINGLE_LINE_EN_TOP, asciiFont })
    }

    const lines = raw.split('|').map(part => part.trim()).filter(Boolean)
    if (lines.length === 0) {
        return { width: 0, columns: new Uint16Array(0) }
    }
    if (lines.length === 1) {
        return buildDotMatrixLineStrip(lines[0], { baseTop: SINGLE_LINE_EN_TOP, asciiFont })
    }

    const topStrip = buildDotMatrixLineStrip(lines[0], { baseTop: TWO_LINE_EN_TOP_FIRST })
    const bottomStrip = buildDotMatrixLineStrip(lines[1], { baseTop: TWO_LINE_EN_TOP_SECOND })
    const combinedWidth = Math.max(topStrip.width, bottomStrip.width)
    const combined = new Uint16Array(combinedWidth)

    const topOffset = Math.floor((combinedWidth - topStrip.width) * 0.5)
    for (let i = 0; i < topStrip.width; i++) {
        combined[topOffset + i] |= topStrip.columns[i]
    }

    const bottomOffset = Math.floor((combinedWidth - bottomStrip.width) * 0.5)
    for (let i = 0; i < bottomStrip.width; i++) {
        combined[bottomOffset + i] |= bottomStrip.columns[i]
    }

    return {
        width: combinedWidth,
        columns: combined,
    }
}

/**
 * Parses `stop_name_zh` (supporting `>` phase splits, e.g. `北角官立小學>雲景道`)
 * into compiled 16-dot single-line LED strips (5s for single-stage names, or 2s per
 * leading stage and 4s for the final stage when split by `>`), using the 8×16 tall
 * bold half-width font for digits, uppercase/lowercase letters, and symbols.
 */
export const buildChinesePhaseStrips = (stopZh = '') => {
    const source = String(stopZh ?? '').trim()
    if (!source) return []

    const rawStages = source.split('>').map(stage => stage.trim()).filter(Boolean)
    if (rawStages.length === 0) return []

    const compiledStrips = rawStages
        .map(stage => stage.replace(/\s*\|\s*/g, ' ').trim())
        .filter(Boolean)
        .map(stage => buildDotMatrixStrip(stage, { asciiFont: '8x16' }))
        .filter(strip => strip.width > 0)

    return compiledStrips.map((strip, index) => ({
        ...strip,
        baseDurationMs: getStopStageDurationMs(index, compiledStrips.length, PHASE_DURATION_MS),
    }))
}

/**
 * Parses `stop_name_en` (supporting `>` stage splits and `|` two-line wraps,
 * e.g. `SHEUNG SHUI|BBI>SHEUNG SHUI|STATION`) into compiled LED strips (5s for
 * single-stage names, or 2s per leading `>` stage and 4s for the final stage).
 */
export const buildEnglishPhaseStrips = (stopEn = '', legacyFallbackEn = '') => {
    const primary = String(stopEn ?? '').trim()
    const fallback = String(legacyFallbackEn ?? '').trim()
    const source = hasStopNameSeparators(primary)
        ? primary
        : (hasStopNameSeparators(fallback) ? fallback : (primary || fallback))
    if (!source) return []

    const rawStages = source.split('>').map(stage => stage.trim()).filter(Boolean)
    if (rawStages.length === 0) return []

    const stageGroups = rawStages
        .map(stage => stage.split('|').map(line => line.trim()).filter(Boolean))
        .filter(lines => lines.length > 0)
    const strips = []

    stageGroups.forEach((lines, stageIndex) => {
        const stageDurationMs = getStopStageDurationMs(stageIndex, stageGroups.length, PHASE_DURATION_MS)
        const chunks = []
        if (lines.length <= 2) {
            chunks.push(lines.join('|'))
        } else {
            for (let i = 0; i < lines.length; i += 2) {
                chunks.push(lines.slice(i, i + 2).join('|'))
            }
        }

        const chunkDurationMs = stageDurationMs / chunks.length
        for (const chunk of chunks) {
            const compiled = buildDotMatrixStrip(chunk)
            if (compiled.width > 0) {
                strips.push({ ...compiled, baseDurationMs: chunkDurationMs })
            }
        }
    })

    return strips
}

/**
 * Slices or centers a compiled strip onto a fixed `128 × 16` viewport grid (`Uint16Array(128)`),
 * applying `yOffset` (`15 -> 0`) so each phase slides smoothly up from the bottom of the monitor.
 */
export const projectStripToMatrix = (strip, scrollCol = 0, yOffset = 0, matrixCols = LED_MATRIX_COLS) => {
    const frame = new Uint16Array(matrixCols)
    if (!strip || strip.width === 0 || yOffset >= LED_MATRIX_ROWS) return frame

    const shift = Math.max(0, Math.min(LED_MATRIX_ROWS, yOffset | 0))
    const applyVerticalShift = (bits) => (shift === 0 ? bits : ((bits << shift) & 0xffff))

    if (strip.width <= matrixCols) {
        const startX = Math.floor((matrixCols - strip.width) * 0.5)
        for (let i = 0; i < strip.width; i++) {
            frame[startX + i] = applyVerticalShift(strip.columns[i])
        }
        return frame
    }

    const clampedScroll = Math.max(0, Math.min(scrollCol, strip.width - matrixCols))
    for (let x = 0; x < matrixCols; x++) {
        frame[x] = applyVerticalShift(strip.columns[clampedScroll + x])
    }
    return frame
}

export const getPhaseDurationMs = (baseDurationMs = PHASE_DURATION_MS) =>
    Number.isFinite(baseDurationMs) && baseDurationMs > 0 ? baseDurationMs : PHASE_DURATION_MS

export const getPhaseAnimationOffsets = (
    stripWidth,
    phaseElapsedMs,
    reducedMotion = false,
    matrixCols = LED_MATRIX_COLS,
    phaseDurationMs = PHASE_DURATION_MS
) => {
    if (reducedMotion) {
        return { yOffset: 0, scrollCol: 0 }
    }

    if (phaseElapsedMs < ENTER_DURATION_MS) {
        const step = Math.floor(Math.max(0, phaseElapsedMs) / ENTER_MS_PER_ROW)
        return {
            yOffset: Math.max(1, ENTER_START_OFFSET - step),
            scrollCol: 0,
        }
    }

    const postEnterMs = phaseElapsedMs - ENTER_DURATION_MS
    if (stripWidth <= matrixCols) {
        return { yOffset: 0, scrollCol: 0 }
    }

    const availMs = Math.max(1, phaseDurationMs - ENTER_DURATION_MS)
    const holdStart = Math.min(SCROLL_HOLD_START_MS, availMs * 0.2)
    const holdEnd = Math.min(SCROLL_HOLD_END_MS, availMs * 0.2)
    if (postEnterMs <= holdStart) {
        return { yOffset: 0, scrollCol: 0 }
    }

    const maxScroll = stripWidth - matrixCols
    const scrollWindowMs = Math.max(1, availMs - holdStart - holdEnd)
    const msPerCol = Math.min(SCROLL_MS_PER_COL, scrollWindowMs / maxScroll)
    const scrollCol = Math.min(maxScroll, Math.floor((postEnterMs - holdStart) / msPerCol))
    return { yOffset: 0, scrollCol }
}

/**
 * Resolves which phase (`zh` or `en` stage) and vertical/horizontal offsets should be shown
 * on the `128 × 16` LED matrix at `elapsedMs` since the current stop became active.
 */
export const resolveLedTimelineState = ({
    zhStrips = [],
    zhStrip = null,
    enStrips = [],
    enStrip = null,
    preferEnglishFirst = false,
    elapsedMs = 0,
    reducedMotion = false,
    matrixCols = LED_MATRIX_COLS,
}) => {
    const normalizedZhStrips = Array.isArray(zhStrips) && zhStrips.length > 0
        ? zhStrips
        : (zhStrip ? [zhStrip] : [])
    const normalizedEnStrips = Array.isArray(enStrips) && enStrips.length > 0
        ? enStrips
        : (enStrip ? [enStrip] : [])

    const zhPhases = normalizedZhStrips
        .filter(strip => strip && strip.width > 0)
        .map((strip, index) => ({ id: `zh-${index}`, strip }))
    const enPhases = normalizedEnStrips
        .filter(strip => strip && strip.width > 0)
        .map((strip, index) => ({ id: `en-${index}`, strip }))

    const ordered = preferEnglishFirst
        ? [...enPhases, ...zhPhases]
        : [...zhPhases, ...enPhases]

    const phases = ordered.map(item => ({
        ...item,
        durationMs: getPhaseDurationMs(item.strip.baseDurationMs ?? PHASE_DURATION_MS),
    }))

    if (phases.length === 0) {
        return { phaseId: 'empty', strip: null, scrollCol: 0, yOffset: 0, frameKey: 'empty' }
    }

    const totalCycleMs = phases.reduce((sum, p) => sum + p.durationMs, 0)
    const safeElapsed = ((elapsedMs % totalCycleMs) + totalCycleMs) % totalCycleMs

    let acc = 0
    for (const phase of phases) {
        if (safeElapsed < acc + phase.durationMs) {
            const localElapsed = safeElapsed - acc
            const { yOffset, scrollCol } = getPhaseAnimationOffsets(
                phase.strip.width,
                localElapsed,
                reducedMotion,
                matrixCols,
                phase.durationMs
            )
            return {
                phaseId: phase.id,
                strip: phase.strip,
                scrollCol,
                yOffset,
                frameKey: `${phase.id}:${yOffset}:${scrollCol}`,
            }
        }
        acc += phase.durationMs
    }

    const last = phases[phases.length - 1]
    return {
        phaseId: last.id,
        strip: last.strip,
        scrollCol: 0,
        yOffset: 0,
        frameKey: `${last.id}:0:0`,
    }
}

export const resolveDisplayMessages = (stopZh = '', stopEn = '', stopWrapEn = '') => {
    const cleanZh = String(stopZh ?? '').trim()
    const cleanEn = String(stopEn ?? '').trim()
    const cleanWrapEn = String(stopWrapEn ?? '').trim()
    if (!cleanZh && !cleanEn && !cleanWrapEn) {
        return {
            zhText: DEFAULT_STOP_ZH,
            enText: DEFAULT_STOP_EN,
            wrapEnText: DEFAULT_STOP_WRAP_EN,
        }
    }
    const resolvedEn = hasStopNameSeparators(cleanEn)
        ? cleanEn
        : (cleanWrapEn || cleanEn)
    return {
        zhText: cleanZh,
        enText: resolvedEn,
        wrapEnText: resolvedEn,
    }
}

let cachedSprites = null

const getLedDiodeSprites = () => {
    if (cachedSprites) return cachedSprites
    if (typeof document === 'undefined') return null

    const cell = LED_CELL_PX
    const center = cell * 0.5

    // 1. Pre-rendered matte-black 1024×128 PCB plate with clearly visible 128×16 unlit diffused LED dots
    const unlitBase = document.createElement('canvas')
    unlitBase.width = LED_CANVAS_WIDTH
    unlitBase.height = LED_CANVAS_HEIGHT
    const baseCtx = unlitBase.getContext('2d')

    baseCtx.fillStyle = '#090a0d'
    baseCtx.fillRect(0, 0, LED_CANVAS_WIDTH, LED_CANVAS_HEIGHT)

    for (let row = -1; row <= LED_MATRIX_ROWS; row++) {
        const cy = LED_BORDER_PAD_Y + row * cell + center
        for (let col = 0; col < LED_MATRIX_COLS; col++) {
            const cx = col * cell + center
            baseCtx.fillStyle = '#23262d'
            baseCtx.beginPath()
            baseCtx.arc(cx, cy, 2.45, 0, Math.PI * 2)
            baseCtx.fill()

            baseCtx.fillStyle = '#2e323b'
            baseCtx.beginPath()
            baseCtx.arc(cx - 0.5, cy - 0.5, 0.85, 0, Math.PI * 2)
            baseCtx.fill()
        }
    }

    // 2. Bright warm golden-amber bloom halo sprite (20×20) preserving crisp discrete dot separation
    const bloomSize = 20
    const bloomHalf = bloomSize * 0.5
    const bloomCanvas = document.createElement('canvas')
    bloomCanvas.width = bloomSize
    bloomCanvas.height = bloomSize
    const bloomCtx = bloomCanvas.getContext('2d')
    const bloomGrad = bloomCtx.createRadialGradient(bloomHalf, bloomHalf, 1.3, bloomHalf, bloomHalf, bloomHalf)
    bloomGrad.addColorStop(0, 'rgba(255, 212, 76, 0.48)')
    bloomGrad.addColorStop(0.45, 'rgba(254, 178, 32, 0.24)')
    bloomGrad.addColorStop(1, 'rgba(234, 134, 4, 0)')
    bloomCtx.fillStyle = bloomGrad
    bloomCtx.fillRect(0, 0, bloomSize, bloomSize)

    // 3. Crisp discrete round glowing bright golden-amber LED diode core sprite (8×8)
    const coreCanvas = document.createElement('canvas')
    coreCanvas.width = cell
    coreCanvas.height = cell
    const coreCtx = coreCanvas.getContext('2d')
    const coreGrad = coreCtx.createRadialGradient(center - 0.2, center - 0.2, 0.4, center, center, 3.3)
    coreGrad.addColorStop(0, '#fff9d6')
    coreGrad.addColorStop(0.52, '#ffda58')
    coreGrad.addColorStop(0.83, '#ffb41a')
    coreGrad.addColorStop(1, '#ea8d04')
    coreCtx.fillStyle = coreGrad
    coreCtx.beginPath()
    coreCtx.arc(center, center, 3.25, 0, Math.PI * 2)
    coreCtx.fill()

    cachedSprites = { unlitBase, bloomCanvas, bloomHalf, coreCanvas }
    return cachedSprites
}

/**
 * Renders a `Uint16Array(128)` dot-matrix frame onto a `1024 × 128` 2D canvas with
 * matte-black PCB background, visible unlit dark dots, soft amber-orange bloom, and
 * crisp round glowing orange-amber diodes.
 */
export const renderDotMatrixFrameToCanvas = (canvas, frameColumns) => {
    const ctx = canvas.getContext('2d')
    const sprites = getLedDiodeSprites()
    if (!ctx || !sprites) return

    const { unlitBase, bloomCanvas, bloomHalf, coreCanvas } = sprites
    const cell = LED_CELL_PX
    const center = cell * 0.5

    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(unlitBase, 0, 0)

    ctx.globalCompositeOperation = 'screen'
    for (let col = 0; col < LED_MATRIX_COLS; col++) {
        const colBits = frameColumns[col]
        if (colBits === 0) continue
        const cx = col * cell + center
        for (let row = 0; row < LED_MATRIX_ROWS; row++) {
            if ((colBits & (1 << row)) !== 0) {
                const cy = LED_BORDER_PAD_Y + row * cell + center
                ctx.drawImage(bloomCanvas, cx - bloomHalf, cy - bloomHalf)
            }
        }
    }

    ctx.globalCompositeOperation = 'source-over'
    for (let col = 0; col < LED_MATRIX_COLS; col++) {
        const colBits = frameColumns[col]
        if (colBits === 0) continue
        const x = col * cell
        for (let row = 0; row < LED_MATRIX_ROWS; row++) {
            if ((colBits & (1 << row)) !== 0) {
                ctx.drawImage(coreCanvas, x, LED_BORDER_PAD_Y + row * cell)
            }
        }
    }
}
