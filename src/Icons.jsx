import React from 'react'

export function StudioMark({ playing }) {
  return (
    <svg
      className="studio-mark"
      data-playing={playing}
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" />
      <g fill="#10120d">
        {[10, 20, 28, 16, 9].map((height, index) => (
          <g key={index} className="level">
            <rect
              x={6 + index * 6}
              y={20 - height / 2 + (index > 2 ? 3 : 0)}
              width="4"
              height={height}
              rx="2"
            />
          </g>
        ))}
        <g className="spark">
          <path d="M30 5c.7 3.7 1.7 4.8 5.5 5.5-3.8.7-4.8 1.8-5.5 5.5-.7-3.7-1.7-4.8-5.5-5.5C28.3 9.8 29.3 8.7 30 5Z" />
        </g>
      </g>
    </svg>
  )
}

// All glyphs use one 24-unit grid. Solid accents stay legible on small controls.
const glyph = (drawing) =>
  function Icon({ size = 24, fill = 'none', ...props }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="1.8"
        fill={fill}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        {drawing}
      </svg>
    )
  }

export const Faders = glyph(
  <>
    <path d="M4 2.8v4m0 6.2v8.2M12 2.8v10.4m0 6v2m8-18.4v2m0 6v10.4" />
    <g fill="currentColor" stroke="none">
      <rect x=".9" y="7.8" width="6.2" height="4.3" rx="1.35" />
      <rect x="8.9" y="14.1" width="6.2" height="4.3" rx="1.35" />
      <rect x="16.9" y="5.7" width="6.2" height="4.3" rx="1.35" />
    </g>
  </>,
)

export const Tape = glyph(
  <>
    <rect x="1.3" y="4.1" width="21.4" height="15.8" rx="2.5" />
    <path d="m5 19 1.5-3.1h11L19 19" />
    <path
      d="M7.4 7.5h9.2a3.1 3.1 0 1 1 0 6.2H7.4a3.1 3.1 0 1 1 0-6.2Z M7.5 9.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6M16.5 9.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6"
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
    />
  </>,
)

export const Record = glyph(
  <>
    <circle cx="12" cy="12" r="10" strokeWidth="2" />
    <path d="M5.5 12A6.5 6.5 0 0 1 12 5.5M18.5 12a6.5 6.5 0 0 1-6.5 6.5" strokeWidth="1.6" />
    <path d="m10 8.5 5.8 3.5-5.8 3.5Z" fill="currentColor" strokeWidth="1.4" />
  </>,
)

export const Notes = glyph(
  <path
    stroke="none"
    fill="currentColor"
    d="M7 5.3q0-1 .9-1.2L20 1.8q1-.2 1 1v13.4a4.1 3.3-20 1 1-2.3-3V7L9.3 8.8v10a4.1 3.3-20 1 1-2.3-3Z"
  />,
)
export const Slate = glyph(
  <>
    <g className="clapper">
      <path d="m2 6 18.4-4 .9 4-18.4 4z" />
      <path d="m6.1 5.1 3.4 3.2m3.3-4.7 3.4 3.3" strokeWidth="1.6" />
    </g>
    <path d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    <path d="M10 13v5l4.6-2.5Z" fill="currentColor" strokeWidth="1.6" />
  </>,
)
export const Wave = glyph(<path d="M2 11v3m4-7v10m4-14v18m4-12v6m4-10v14m4-9v4" />)
export const Sparkles = glyph(
  <path d="M10 3c1.2 6.7 2.8 8.3 9.5 9.5-6.7 1.2-8.3 2.8-9.5 9.5-1.2-6.7-2.8-8.3-9.5-9.5C7.2 11.3 8.8 9.7 10 3ZM19 1v6m-3-3h6M20 18v4m-2-2h4" />,
)
export const Frame = glyph(
  <>
    <rect x="2" y="4.6" width="20" height="14.8" rx="2.6" />
    <path d="M9.8 9v6l5-3Z" fill="currentColor" strokeWidth="1.2" />
  </>,
)
export const Headline = glyph(
  <>
    <path d="M3.2 8.5V4.4h17.6v4.1m-8.8-4v15m-3.7 0h7.4" strokeWidth="2.5" />
  </>,
)
export const Lines = glyph(<path d="M3 5h18M3 10h12m-12 5h18M3 20h8" strokeWidth="2.2" />)
export const Hash = glyph(<path d="m10.1 3-4 18m11.8-18-4 18M4 9h17M3 15h17" strokeWidth="2.25" />)
export const Bookmark = glyph(
  <path d="M5.5 20.8V5a2.4 2.4 0 0 1 2.4-2.4h8.2A2.4 2.4 0 0 1 18.5 5v15.8L12 16.6Z" />,
)
export const History = glyph(
  <>
    <path d="M2 4.3V10h5.7M3 9.5A9.1 9.1 0 1 1 4 17" />
    <path d="M12 7.5V12l3.5 2" />
  </>,
)
export const HelpMark = glyph(
  <>
    <circle cx="12" cy="12" r="9.6" />
    <path d="M9.2 9.3c0-3.4 5.6-3.4 5.6 0 0 2.6-2.8 2-2.8 4.2M12 17h.01" strokeWidth="2.2" />
  </>,
)
export const Copy = glyph(
  <>
    <path d="M7.7 8h10.8l3 3v8.4a2 2 0 0 1-2 2H9.7a2 2 0 0 1-2-2z" />
    <path d="M4.2 16.3H4A1.7 1.7 0 0 1 2.3 14.6V4.5A1.9 1.9 0 0 1 4.2 2.6h10a1.9 1.9 0 0 1 1.9 1.9" />
  </>,
)
export const Pencil = glyph(
  <path d="m3.2 20.8 1-5L17 3a1.5 1.5 0 0 1 2.1 0L21 4.9a1.5 1.5 0 0 1 0 2.1L8.2 19.8Zm11.3-15.2 3.9 3.9M4.4 15.7l3.9 3.9" />,
)
export const Shuffle = glyph(
  <path d="M2 6h2.3c6.4 0 7.4 12 14.1 12H22m-3.5-3.5L22 18l-3.5 3.5M2 18h2.3c2.1 0 3.6-1.2 5-3M14.5 8c1.3-1.4 2.6-2 4-2H22m-3.5-3.5L22 6l-3.5 3.5" />,
)
export const Bin = glyph(<path d="M3 6h18M9 3h6M5 6l1.3 15h11.4L19 6m-9 5v5m4-5v5" />)
export const Check = glyph(<path d="m4 12 5.2 5.2L20 6.4" />)
export const ChevronDown = glyph(<path d="m5.4 9 6.6 6.1L18.6 9" />)
export const X = glyph(<path d="M5.5 5.5 18.5 18.5m0-13-13 13" />)
export const Picture = glyph(
  <>
    <rect x="2" y="4" width="20" height="16" rx="3" />
    <circle cx="8" cy="9" r="1.5" />
    <path d="m3 18 5-5 3 3 5-6 6 7" />
  </>,
)
