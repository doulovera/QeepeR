import qr, { type QRCodeErrorCorrectionLevel } from 'qrcode'

export type QrOptions = {
  dark?: string
  light?: string
  size?: number
  margin?: number
  errorCorrectionLevel?: QRCodeErrorCorrectionLevel
}

export type RgbaColor = {
  hex: string
  r: number
  g: number
  b: number
  a: number
}

const DEFAULT_DARK: RgbaColor = { hex: '#000000', r: 0, g: 0, b: 0, a: 255 }
const DEFAULT_LIGHT: RgbaColor = {
  hex: '#ffffff',
  r: 255,
  g: 255,
  b: 255,
  a: 255,
}
const DEFAULT_MARGIN = 0.5
const SVG_CACHE_MAX = 2048

const svgCache = new Map<string, string>()

export function parseHexColor(
  input: string | undefined,
  fallback: RgbaColor,
): RgbaColor {
  if (!input) return fallback
  let hex = input.charCodeAt(0) === 35 ? input.slice(1) : input
  if (hex.length === 3 || hex.length === 4) {
    hex =
      hex[0] +
      hex[0] +
      hex[1] +
      hex[1] +
      hex[2] +
      hex[2] +
      (hex.length === 4 ? hex[3] + hex[3] : 'ff')
  } else if (hex.length === 6) {
    hex += 'ff'
  } else if (hex.length !== 8) {
    return fallback
  }
  const n = Number.parseInt(hex, 16)
  if (Number.isNaN(n)) return fallback
  const r = (n >>> 24) & 255
  const g = (n >>> 16) & 255
  const b = (n >>> 8) & 255
  const a = n & 255
  return { hex: `#${hex.slice(0, 6).toLowerCase()}`, r, g, b, a }
}

const NUMERIC_RE = /^\d+$/
const ALPHANUMERIC_RE = /^[0-9A-Z $%*+\-./:]+$/
const LONG_OPTIMIZABLE_RUN_RE = /\d{10}|[0-9A-Z $%*+\-./:]{14}/
const textEncoder = new TextEncoder()

export function createQrModules(
  content: string,
  errorCorrectionLevel?: QRCodeErrorCorrectionLevel,
) {
  const opts = { errorCorrectionLevel, maskPattern: 0 as const }
  if (NUMERIC_RE.test(content)) {
    return qr.create([{ data: content, mode: 'numeric' }], opts).modules
  }
  if (ALPHANUMERIC_RE.test(content)) {
    return qr.create([{ data: content, mode: 'alphanumeric' }], opts).modules
  }
  if (!LONG_OPTIMIZABLE_RUN_RE.test(content)) {
    return qr.create(
      [{ data: textEncoder.encode(content), mode: 'byte' }],
      opts,
    ).modules
  }
  return qr.create(content, opts).modules
}

export function renderQrSvgFromModules(
  modules: { size: number; data: Uint8Array },
  options?: QrOptions,
): string {
  const size = modules.size
  const data = modules.data
  const margin = options?.margin ?? DEFAULT_MARGIN
  const dark = parseHexColor(options?.dark, DEFAULT_DARK)
  const light = parseHexColor(options?.light, DEFAULT_LIGHT)
  const fullSize = size + margin * 2

  let path = ''
  for (let row = 0; row < size; row++) {
    const rowOffset = row * size
    const y = row + margin + 0.5
    let col = 0
    while (col < size) {
      if (data[rowOffset + col]) {
        const start = col
        col++
        while (col < size && data[rowOffset + col]) col++
        path += `M${start + margin} ${y}h${col - start}`
      } else {
        col++
      }
    }
  }

  const dims = options?.size
    ? ` width="${options.size}" height="${options.size}"`
    : ''
  const bg =
    light.a > 0
      ? `<path fill="${light.hex}"${light.a < 255 ? ` fill-opacity="${(light.a / 255).toFixed(2)}"` : ''} d="M0 0h${fullSize}v${fullSize}H0z"/>`
      : ''
  const fg = `<path stroke="${dark.hex}"${dark.a < 255 ? ` stroke-opacity="${(dark.a / 255).toFixed(2)}"` : ''} d="${path}"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg"${dims} viewBox="0 0 ${fullSize} ${fullSize}" shape-rendering="crispEdges">${bg}${fg}</svg>`
}

function cacheKey(content: string, options?: QrOptions): string {
  if (!options) return content
  return `${content}\0${options.dark ?? ''}\0${options.light ?? ''}\0${options.size ?? ''}\0${options.margin ?? ''}\0${options.errorCorrectionLevel ?? ''}`
}

export function generateQrSync(content: string, options?: QrOptions): string {
  const key = cacheKey(content, options)
  const cached = svgCache.get(key)
  if (cached !== undefined) {
    // Refresh LRU position only when cache is near capacity
    if (svgCache.size > SVG_CACHE_MAX - 64) {
      svgCache.delete(key)
      svgCache.set(key, cached)
    }
    return cached
  }

  const modules = createQrModules(content, options?.errorCorrectionLevel)
  const svg = renderQrSvgFromModules(modules, options)

  if (svgCache.size >= SVG_CACHE_MAX) {
    const oldest = svgCache.keys().next().value
    if (oldest !== undefined) svgCache.delete(oldest)
  }
  svgCache.set(key, svg)
  return svg
}

export async function generateQr(
  content: string,
  options?: QrOptions,
): Promise<string> {
  return generateQrSync(content, options)
}

/** Smallest width qrcode can honor: one pixel per module plus the margin. */
export function getMinQrSize(content: string, options?: QrOptions) {
  const margin = options?.margin ?? DEFAULT_MARGIN
  const modules = createQrModules(content, options?.errorCorrectionLevel).size
  return Math.ceil(modules + margin * 2)
}
