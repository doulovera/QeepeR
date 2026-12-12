import type { SVGProps } from 'react'

// A 16-point star: 32 vertices alternating between an outer and inner radius.
// Rounded so the server and browser render identical coordinates.
const RAYS = Array.from({ length: 32 }, (_, i) => {
  const angle = (i * Math.PI) / 16
  const radius = i % 2 ? 49 : 61
  const x = 64 + radius * Math.cos(angle)
  const y = 64 + radius * Math.sin(angle)
  return `${x.toFixed(2)},${y.toFixed(2)}`
}).join(' ')

export const Smile = ({
  outline = 3,
  ...props
}: SVGProps<SVGSVGElement> & { outline?: number }) => (
  <svg viewBox="0 0 128 128" aria-hidden="true" overflow="visible" {...props}>
    <polygon
      points={RAYS}
      fill="#ffdc33"
      stroke="#000"
      strokeWidth={outline}
      strokeLinejoin="round"
    />
    <ellipse cx="52" cy="52" rx="5" ry="12" />
    <ellipse cx="76" cy="52" rx="5" ry="12" />
    <path
      d="M37 72c11 26 43 26 54 0M33 75l8-6m46 0 8 6"
      fill="none"
      stroke="#000"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
  </svg>
)
