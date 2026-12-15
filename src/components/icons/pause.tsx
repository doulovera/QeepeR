import type { SVGProps } from 'react'

const Pause = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path
      d="M10 2H14a10 10 0 1 1 0 20H10a10 10 0 1 1 0-20M9 8v8m6-8v8"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    />
  </svg>
)

export { Pause }
