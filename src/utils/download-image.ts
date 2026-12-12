'use client'

export function downloadSvg(name: string, svg: string) {
  try {
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${name}.svg`
    a.click()
    URL.revokeObjectURL(url)
    return true
  } catch (error) {
    console.error('Error downloading SVG:', error)
    return false
  }
}

/** Rasterizes a square QR SVG to a PNG at least `size` pixels wide. */
export function downloadPng(name: string, svg: string, size = 1024) {
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    // A whole number of pixels per module keeps every square the same size.
    const modules = Number(svg.match(/viewBox="0 0 ([\d.]+)/)?.[1]) || size
    const outputSize = Math.ceil(size / modules) * modules
    canvas.width = outputSize
    canvas.height = outputSize

    const img = new Image()
    // Some browsers refuse to draw an SVG that has no intrinsic size.
    const sizedSvg = svg.replace(
      '<svg ',
      `<svg width="${outputSize}" height="${outputSize}" `,
    )
    const url = URL.createObjectURL(
      new Blob([sizedSvg], { type: 'image/svg+xml;charset=utf-8' }),
    )

    img.onload = () => {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, outputSize, outputSize)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, outputSize, outputSize)

      const a = document.createElement('a')
      a.href = canvas.toDataURL('image/png')
      a.download = `${name}.png`
      a.click()
      URL.revokeObjectURL(url)
    }
    img.onerror = () => URL.revokeObjectURL(url)
    img.src = url

    return true
  } catch (error) {
    console.error('Error downloading PNG:', error)
    return false
  }
}
