import type { SVGProps } from 'react'

const Edit = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path
      d="M13 5H3v16h16V11M8 16l1-5L18 2l4 4-9 9zM16 4l4 4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    />
  </svg>
)

export { Edit }
