import type { SVGProps } from 'react'

export const LogoMark = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 25 25" aria-hidden="true" {...props}>
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M0 0h11v11H0zM3 3v5h5V3zM14 0h11v11H14zM17 3v5h5V3zM0 14h11v11H0zM3 17v5h5v-5zM14 14h5v5h-5zm7 0h4v4h-4zM14 21h4v4h-4zm6-1h5v5h-5z"
    />
  </svg>
)
