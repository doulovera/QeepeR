import type { SVGProps } from 'react'

const Key = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path
      d="M2.5 15.5a5 5 0 1 0 10 0 5 5 0 1 0-10 0M11.2 12 20.5 2.5m-3.8 3.9 3.8 3.8m-7.3-.2 2.8 2.8"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    />
  </svg>
)

export { Key }
