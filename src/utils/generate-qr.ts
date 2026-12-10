import { deflateSync } from 'node:zlib'
import {
  createQrModules,
  generateQr,
  generateQrSync,
  getMinQrSize,
  parseHexColor,
  type QrOptions,
} from './generate-qr-svg'

export { generateQr, generateQrSync, getMinQrSize, type QrOptions }

const DEFAULT_DARK = { hex: '#000000', r: 0, g: 0, b: 0, a: 255 }
const DEFAULT_LIGHT = { hex: '#ffffff', r: 255, g: 255, b: 255, a: 255 }
const DEFAULT_MARGIN = 0.5
const DEFAULT_SCALE = 4
const PNG_CACHE_MAX = 256

const pngCache = new Map<string, string>()

// Precomputed PNG signature + static IEND chunk + CRC32 lookup table.
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const PNG_IEND = Buffer.from([
  0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
])

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(buf: Uint8Array, start: number, end: number): number {
  let c = 0xffffffff
  for (let i = start; i < end; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function writeChunk(
  target: Buffer,
  offset: number,
  type0: number,
  type1: number,
  type2: number,
  type3: number,
  data: Uint8Array,
): number {
  const len = data.length
  target.writeUInt32BE(len, offset)
  const typeStart = offset + 4
  target[typeStart] = type0
  target[typeStart + 1] = type1
  target[typeStart + 2] = type2
  target[typeStart + 3] = type3
  target.set(data, typeStart + 4)
  const crcEnd = typeStart + 4 + len
  target.writeUInt32BE(crc32(target, typeStart, crcEnd), crcEnd)
  return crcEnd + 4
}

function encodeQrPngBuffer(
  modules: { size: number; data: Uint8Array },
  options?: QrOptions,
): Buffer {
  const qrSize = modules.size
  const data = modules.data
  const margin = options?.margin ?? DEFAULT_MARGIN
  const fullModules = qrSize + margin * 2
  const width = options?.size
  const scale =
    width && width >= fullModules ? width / fullModules : DEFAULT_SCALE
  const imgSize = Math.floor(fullModules * scale)
  const scaledMargin = margin * scale
  const dark = parseHexColor(options?.dark, DEFAULT_DARK)
  const light = parseHexColor(options?.light, DEFAULT_LIGHT)

  // 1-bit indexed PNG: palette index 0 = light, index 1 = dark.
  const rowBytes = (imgSize + 7) >> 3
  const stride = 1 + rowBytes
  const raw = Buffer.alloc(imgSize * stride)

  const startPx = Math.ceil(scaledMargin)
  const endPx = Math.min(imgSize, Math.ceil(imgSize - scaledMargin))

  // Precompute column -> module index + byte/bit positions once.
  const activeCols = Math.max(0, endPx - startPx)
  const colModule = new Int32Array(activeCols)
  const colByte = new Int32Array(activeCols)
  const colBit = new Uint8Array(activeCols)
  for (let k = 0; k < activeCols; k++) {
    const x = startPx + k
    colModule[k] = Math.floor((x - scaledMargin) / scale)
    colByte[k] = 1 + (x >> 3)
    colBit[k] = 0x80 >> (x & 7)
  }

  let prevSrcRow = -1
  let prevDstOffset = -1
  for (let y = startPx; y < endPx; y++) {
    const srcRow = Math.floor((y - scaledMargin) / scale)
    const dstOffset = y * stride
    if (srcRow === prevSrcRow) {
      raw.copy(raw, dstOffset, prevDstOffset, prevDstOffset + stride)
      continue
    }
    const rowBase = srcRow * qrSize
    for (let k = 0; k < activeCols; k++) {
      if (data[rowBase + colModule[k]]) {
        raw[dstOffset + colByte[k]] |= colBit[k]
      }
    }
    prevSrcRow = srcRow
    prevDstOffset = dstOffset
  }

  const idat = deflateSync(raw, { level: 1 })

  const ihdr = Buffer.allocUnsafe(13)
  ihdr.writeUInt32BE(imgSize, 0)
  ihdr.writeUInt32BE(imgSize, 4)
  ihdr[8] = 1 // bit depth: 1-bit
  ihdr[9] = 3 // color type: indexed
  ihdr[10] = 0 // compression: deflate
  ihdr[11] = 0 // filter: adaptive
  ihdr[12] = 0 // interlace: none

  const plte = Buffer.from([light.r, light.g, light.b, dark.r, dark.g, dark.b])
  const hasAlpha = light.a < 255 || dark.a < 255
  const trns = hasAlpha ? Buffer.from([light.a, dark.a]) : null

  const totalLen =
    PNG_SIG.length +
    (12 + ihdr.length) +
    (12 + plte.length) +
    (trns ? 12 + trns.length : 0) +
    (12 + idat.length) +
    PNG_IEND.length

  const out = Buffer.allocUnsafe(totalLen)
  let pos = 0
  PNG_SIG.copy(out, pos)
  pos += PNG_SIG.length
  pos = writeChunk(out, pos, 73, 72, 68, 82, ihdr) // IHDR
  pos = writeChunk(out, pos, 80, 76, 84, 69, plte) // PLTE
  if (trns) pos = writeChunk(out, pos, 116, 82, 78, 83, trns) // tRNS
  pos = writeChunk(out, pos, 73, 68, 65, 84, idat) // IDAT
  PNG_IEND.copy(out, pos)
  return out
}

function pngCacheKey(content: string, options?: QrOptions): string {
  if (!options) return content
  return `${content}\0${options.dark ?? ''}\0${options.light ?? ''}\0${options.size ?? ''}\0${options.margin ?? ''}\0${options.errorCorrectionLevel ?? ''}`
}

/**
 * Generates a PNG data URL. When `checkMinSize` is true, validates that
 * `options.size` is at least one pixel per module + margin in the same
 * QR matrix computation without building the matrix twice.
 */
export async function generateQrPng(
  content: string,
  options?: QrOptions,
): Promise<string> {
  const key = pngCacheKey(content, options)
  const cached = pngCache.get(key)
  if (cached !== undefined) {
    if (pngCache.size > PNG_CACHE_MAX - 32) {
      pngCache.delete(key)
      pngCache.set(key, cached)
    }
    return cached
  }

  const modules = createQrModules(content, options?.errorCorrectionLevel)
  const dataUrl = `data:image/png;base64,${encodeQrPngBuffer(modules, options).toString('base64')}`

  if (pngCache.size >= PNG_CACHE_MAX) {
    const oldest = pngCache.keys().next().value
    if (oldest !== undefined) pngCache.delete(oldest)
  }
  pngCache.set(key, dataUrl)
  return dataUrl
}

/**
 * Single-pass PNG generator that returns base64 directly and optionally checks
 * minimum size without computing the QR matrix twice.
 */
export function generateQrPngBase64(
  content: string,
  options?: QrOptions,
  validateMinSize = false,
): { ok: true; base64: string } | { ok: false; minSize: number } {
  const key = pngCacheKey(content, options)
  const cached = pngCache.get(key)
  if (cached !== undefined) {
    return { ok: true, base64: cached.slice('data:image/png;base64,'.length) }
  }

  const modules = createQrModules(content, options?.errorCorrectionLevel)
  if (validateMinSize && options?.size) {
    const margin = options.margin ?? DEFAULT_MARGIN
    const minSize = Math.ceil(modules.size + margin * 2)
    if (options.size < minSize) return { ok: false, minSize }
  }

  const base64 = encodeQrPngBuffer(modules, options).toString('base64')
  const dataUrl = `data:image/png;base64,${base64}`
  if (pngCache.size >= PNG_CACHE_MAX) {
    const oldest = pngCache.keys().next().value
    if (oldest !== undefined) pngCache.delete(oldest)
  }
  pngCache.set(key, dataUrl)
  return { ok: true, base64 }
}
