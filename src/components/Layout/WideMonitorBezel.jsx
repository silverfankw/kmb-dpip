import { memo, useId } from 'react'

const SCREWS = [
    { id: 'tl', cx: 46, cy: 34 },
    { id: 'tr', cx: 1644, cy: 34 },
    { id: 'bl', cx: 126, cy: 432 },
    { id: 'br', cx: 1564, cy: 432 },
]

// Rounded trapezoid silhouette matching the wide bus bulkhead acrylic panel (1690 × 464)
const OUTER_BEZEL_PATH =
    'M 30 2 L 1660 2 Q 1680 2 1676.2 21.6 L 1596.1 430.6 Q 1590 462 1558 462 L 132 462 Q 100 462 93.9 430.6 L 13.8 21.6 Q 10 2 30 2 Z'

const INNER_BEZEL_PATH =
    'M 31.5 5.5 L 1658.5 5.5 Q 1675.5 5.5 1672.2 22.2 L 1592.6 430 Q 1587 458.5 1558 458.5 L 132 458.5 Q 103 458.5 97.4 430 L 17.8 22.2 Q 14.5 5.5 31.5 5.5 Z'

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
            viewBox="0 0 1690 464"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <clipPath id={clipId}>
                    <path d={OUTER_BEZEL_PATH} />
                </clipPath>

                <linearGradient id={panelFillId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0c0e13" />
                    <stop offset="8%" stopColor="#06080b" />
                    <stop offset="52%" stopColor="#030406" />
                    <stop offset="100%" stopColor="#06080b" />
                </linearGradient>

                <linearGradient id={topSheenId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.07" />
                    <stop offset="40%" stopColor="#ffffff" stopOpacity="0.018" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>

                <linearGradient id={diagSheenId} x1="0.1" y1="0" x2="0.85" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.02" />
                    <stop offset="28%" stopColor="#ffffff" stopOpacity="0.006" />
                    <stop offset="52%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="76%" stopColor="#ffffff" stopOpacity="0.01" />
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
                <rect x="0" y="0" width="1690" height="42" fill={`url(#${topSheenId})`} />
                <rect x="0" y="0" width="1690" height="464" fill={`url(#${diagSheenId})`} />
            </g>

            {/* Inner glossy bevel highlight */}
            <path
                d={INNER_BEZEL_PATH}
                fill="none"
                stroke="rgba(255, 255, 255, 0.035)"
                strokeWidth="0.8"
            />

            {/* Outer metallic chamfered rim */}
            <path
                d={OUTER_BEZEL_PATH}
                fill="none"
                stroke={`url(#${rimGradId})`}
                strokeWidth="1.4"
            />

            {/* Recessed aperture framing the LCD screen */}
            <rect
                x="192.5"
                y="49.5"
                width="1305"
                height="370.6"
                rx="4"
                fill="#000000"
            />

            {/* Four corner mounting screws */}
            {SCREWS.map(({ id, cx, cy }) => (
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
                    {/* Circular inner socket recess */}
                    <circle
                        r="4.8"
                        fill="#171b22"
                        stroke="rgba(255, 255, 255, 0.26)"
                        strokeWidth="0.8"
                    />
                    <circle r="2.2" fill="#0c0f14" />
                </g>
            ))}
        </svg>
    )
})
