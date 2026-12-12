import type { SVGProps } from 'react'

const Plug = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path
      d="M8 2v6m8-6v6M5 8h14v4a7 7 0 0 1-14 0zM12 19v3"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    />
  </svg>
)

export { Plug }
