import qr, { type QRCodeErrorCorrectionLevel } from 'qrcode'

type QrOptions = {
  dark?: string
  light?: string
  size?: number
  margin?: number
  errorCorrectionLevel?: QRCodeErrorCorrectionLevel
}

function qrOptions(options?: QrOptions) {
  return {
    color: {
      dark: options?.dark || '#000',
      light: options?.light || '#fff',
    },
    margin: options?.margin ?? 0.5,
    width: options?.size,
    errorCorrectionLevel: options?.errorCorrectionLevel,
  }
}

export async function generateQr(content: string, options?: QrOptions) {
  return qr.toString(content, { ...qrOptions(options), type: 'svg' })
}

/**
 * The smallest grid (25 modules) for `generateQrSvg`. Without it, the squares of
 * a preview change size after the first few characters.
 */
const MIN_VERSION = 2

/**
 * Synchronous variant for previews that follow the user's typing. Black on
 * white with the 4-module quiet zone scanners expect. Throws when the content
 * does not fit in a QR code.
 */
export function generateQrSvg(content: string) {
  const margin = 4
  const options = { errorCorrectionLevel: 'M' } as const
  let code = qr.create(content, options)
  if (code.version < MIN_VERSION) {
    code = qr.create(content, { ...options, version: MIN_VERSION })
  }
  const { size, data } = code.modules
  let path = ''
  data.forEach((filled, i) => {
    if (!filled) return
    path += `M${(i % size) + margin} ${Math.floor(i / size) + margin}h1v1h-1z`
  })
  const side = size + margin * 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#000" d="${path}"/></svg>`
}

/** A data URL keeps this utility usable by both browser and Node callers. */
export async function generateQrPng(content: string, options?: QrOptions) {
  return qr.toDataURL(content, { ...qrOptions(options), type: 'image/png' })
}

/** Smallest width qrcode can honor: one pixel per module plus the margin. */
export function getMinQrSize(content: string, options?: QrOptions) {
  const { margin, errorCorrectionLevel } = qrOptions(options)
  const modules = qr.create(content, { errorCorrectionLevel }).modules.size
  return Math.ceil(modules + margin * 2)
}
