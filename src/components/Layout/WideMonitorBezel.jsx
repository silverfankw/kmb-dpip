import { memo, useId } from 'react'

const SCREWS = [
    { id: 'tl', cx: 44, cy: 34, angle: 12 },
    { id: 'tr', cx: 1556, cy: 34, angle: 38 },
    { id: 'bl', cx: 102, cy: 382, angle: -22 },
    { id: 'br', cx: 1498, cy: 382, angle: 54 },
]

// Rounded trapezoid silhouette matching the wide bus bulkhead acrylic panel (1600 × 416)
const OUTER_BEZEL_PATH =
    'M 34 2 L 1566 2 Q 1590 2 1586.5 25.8 L 1533.5 390.2 Q 1530 414 1506 414 L 94 414 Q 70 414 66.5 390.2 L 13.5 25.8 Q 10 2 34 2 Z'

const INNER_BEZEL_PATH =
    'M 36 5.5 L 1564 5.5 Q 1586 5.5 1582.8 27.5 L 1530.2 388.5 Q 1527 410.5 1505 410.5 L 95 410.5 Q 73 410.5 69.8 388.5 L 17.2 27.5 Q 14 5.5 36 5.5 Z'

// 6-lobe Torx drive recess centered at (0, 0)
const TORX_DRIVE_PATH =
    'M 0 -5.2 C 1.2 -5.2 1.5 -3.7 2.4 -3.2 C 3.3 -2.7 4.6 -3.3 5.2 -2.2 C 5.8 -1.2 4.5 -0.3 4.5 0.7 C 4.5 1.7 5.8 2.6 5.2 3.6 C 4.6 4.7 3.3 4.1 2.4 4.6 C 1.5 5.1 1.2 6.6 0 6.6 C -1.2 6.6 -1.5 5.1 -2.4 4.6 C -3.3 4.1 -4.6 4.7 -5.2 3.6 C -5.8 2.6 -4.5 1.7 -4.5 0.7 C -4.5 -0.3 -5.8 -1.2 -5.2 -2.2 C -4.6 -3.3 -3.3 -2.7 -2.4 -3.2 C -1.5 -3.7 -1.2 -5.2 0 -5.2 Z'

export const WideMonitorBezel = memo(function WideMonitorBezel() {
    const uid = useId().replace(/:/g, '')
    const panelFillId = `${uid}-panel`
    const topSheenId = `${uid}-top-sheen`
    const diagSheenId = `${uid}-diag-sheen`
    const rimGradId = `${uid}-rim`
    const screwMetalId = `${uid}-screw-metal`
    const screwBevelId = `${uid}-screw-bevel`
    const clipId = `${uid}-clip`

    return (
        <svg
            className="wide-monitor-bezel"
            viewBox="0 0 1600 416"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <clipPath id={clipId}>
                    <path d={OUTER_BEZEL_PATH} />
                </clipPath>

                <linearGradient id={panelFillId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#12151b" />
                    <stop offset="8%" stopColor="#07090d" />
                    <stop offset="52%" stopColor="#030406" />
                    <stop offset="100%" stopColor="#07090d" />
                </linearGradient>

                <linearGradient id={topSheenId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                    <stop offset="35%" stopColor="#ffffff" stopOpacity="0.04" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>

                <linearGradient id={diagSheenId} x1="0.1" y1="0" x2="0.85" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.05" />
                    <stop offset="28%" stopColor="#ffffff" stopOpacity="0.015" />
                    <stop offset="52%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="76%" stopColor="#ffffff" stopOpacity="0.025" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>

                <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d7dee8" stopOpacity="0.72" />
                    <stop offset="14%" stopColor="#8a95a5" stopOpacity="0.52" />
                    <stop offset="55%" stopColor="#3d4654" stopOpacity="0.55" />
                    <stop offset="92%" stopColor="#647082" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#9aa6b8" stopOpacity="0.58" />
                </linearGradient>

                <radialGradient id={screwMetalId} cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#f5f7fa" />
                    <stop offset="32%" stopColor="#cfd6df" />
                    <stop offset="68%" stopColor="#7f8894" />
                    <stop offset="100%" stopColor="#424a54" />
                </radialGradient>

                <linearGradient id={screwBevelId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#000000" stopOpacity="0.9" />
                    <stop offset="65%" stopColor="#1b2029" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#d8e0ea" stopOpacity="0.32" />
                </linearGradient>
            </defs>

            {/* Glossy jet-black acrylic trapezoidal panel */}
            <path d={OUTER_BEZEL_PATH} fill={`url(#${panelFillId})`} />

            {/* Subtle glass reflections clipped to panel */}
            <g clipPath={`url(#${clipId})`}>
                <rect x="0" y="0" width="1600" height="84" fill={`url(#${topSheenId})`} />
                <rect x="0" y="0" width="1600" height="416" fill={`url(#${diagSheenId})`} />
            </g>

            {/* Inner glossy bevel highlight */}
            <path
                d={INNER_BEZEL_PATH}
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="1.2"
            />

            {/* Outer metallic chamfered rim */}
            <path
                d={OUTER_BEZEL_PATH}
                fill="none"
                stroke={`url(#${rimGradId})`}
                strokeWidth="3.2"
            />

            {/* Recessed aperture framing the LCD screen */}
            <rect
                x="149"
                y="54.6"
                width="1302"
                height="297.6"
                rx="4"
                fill="#000000"
            />

            {/* Four corner mounting screws */}
            {SCREWS.map(({ id, cx, cy, angle }) => (
                <g key={id} transform={`translate(${cx}, ${cy})`}>
                    {/* Recessed counterbore well */}
                    <circle r="13.8" fill="#010203" stroke={`url(#${screwBevelId})`} strokeWidth="1.4" />
                    {/* Stainless-steel button screw head */}
                    <circle
                        r="11.2"
                        fill={`url(#${screwMetalId})`}
                        stroke="rgba(255, 255, 255, 0.42)"
                        strokeWidth="0.9"
                    />
                    {/* Subtle machined inner ring */}
                    <circle
                        r="8.4"
                        fill="none"
                        stroke="rgba(20, 25, 32, 0.28)"
                        strokeWidth="0.8"
                    />
                    {/* Security Torx drive recess */}
                    <g transform={`rotate(${angle}) translate(0, -0.7)`}>
                        <path
                            d={TORX_DRIVE_PATH}
                            fill="#171b22"
                            stroke="rgba(255, 255, 255, 0.22)"
                            strokeWidth="0.65"
                        />
                        <circle cy="0.7" r="1.45" fill="#9ba4b0" />
                    </g>
                </g>
            ))}
        </svg>
    )
})
