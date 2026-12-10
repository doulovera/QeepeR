import { useTranslations } from '@/i18n/provider'
import { Card } from '../ui/card'

// Precomputed QR matrix paths for "qeeper" (ECL L, 21x21) so the placeholder
// renders in 2 SVG paths without bundling or executing the qrcode library.
const SAMPLE_SIZE = 21
const SAMPLE_FINDER_PATH =
  'M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3zM0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2z'
const SAMPLE_DATA_PATH =
  'M8 0h5v1h-5zM9 1h1v1h-1zM11 1h1v1h-1zM9 2h2v1h-2zM9 3h3v1h-3zM10 4h1v1h-1zM12 4h1v1h-1zM11 5h2v1h-2zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM8 7h5v1h-5zM0 8h2v1h-2zM3 8h2v1h-2zM6 8h1v1h-1zM9 8h2v1h-2zM12 8h1v1h-1zM14 8h1v1h-1zM20 8h1v1h-1zM2 9h4v1h-4zM9 9h2v1h-2zM12 9h1v1h-1zM14 9h1v1h-1zM16 9h3v1h-3zM2 10h1v1h-1zM6 10h1v1h-1zM8 10h1v1h-1zM13 10h2v1h-2zM16 10h1v1h-1zM18 10h3v1h-3zM1 11h1v1h-1zM3 11h3v1h-3zM8 11h2v1h-2zM11 11h1v1h-1zM18 11h2v1h-2zM0 12h3v1h-3zM4 12h5v1h-5zM14 12h1v1h-1zM17 12h1v1h-1zM19 12h2v1h-2zM8 13h5v1h-5zM17 13h2v1h-2zM12 14h7v1h-7zM9 15h5v1h-5zM17 15h2v1h-2zM8 16h1v1h-1zM11 16h2v1h-2zM14 16h2v1h-2zM19 16h2v1h-2zM8 17h1v1h-1zM11 17h2v1h-2zM15 17h1v1h-1zM17 17h2v1h-2zM9 18h2v1h-2zM14 18h1v1h-1zM16 18h5v1h-5zM8 19h3v1h-3zM13 19h3v1h-3zM17 19h4v1h-4zM8 20h2v1h-2zM11 20h1v1h-1zM16 20h1v1h-1z'

interface Props {
  svg: string
  className?: string
}
export const QrImage = ({ svg, className }: Props) => {
  const t = useTranslations()
  return (
    <Card shadow={false} className={className}>
      {svg ? (
        <div
          data-qr-preview
          className="aspect-square h-full w-full"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: svg is sanitized
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div
          data-qr-preview
          aria-label={t('samplePreview')}
          className="aspect-square h-full w-full bg-white p-4"
        >
          <svg
            viewBox={`0 0 ${SAMPLE_SIZE} ${SAMPLE_SIZE}`}
            className="h-full w-full"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path
              d={SAMPLE_FINDER_PATH}
              fillRule="evenodd"
              className="fill-black"
            />
            <path d={SAMPLE_DATA_PATH} className="fill-black/20" />
          </svg>
        </div>
      )}
    </Card>
  )
}
