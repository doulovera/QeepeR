import { useEffect, useState } from 'react'

export type ScreenSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const QUERIES: ReadonlyArray<readonly [Exclude<ScreenSize, 'xs'>, string]> = [
  ['2xl', '(min-width: 1536px)'],
  ['xl', '(min-width: 1280px)'],
  ['lg', '(min-width: 1024px)'],
  ['md', '(min-width: 768px)'],
  ['sm', '(min-width: 640px)'],
]

const sizeOrder: ScreenSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl']

export const isAtLeast = (
  current: ScreenSize,
  minimum: ScreenSize,
): boolean => {
  return sizeOrder.indexOf(current) >= sizeOrder.indexOf(minimum)
}

export const useScreen = () => {
  const [screenSize, setScreenSize] = useState<ScreenSize>('xs')

  useEffect(() => {
    const mediaLists = QUERIES.map(
      ([size, query]) => [size, window.matchMedia(query)] as const,
    )

    const update = () => {
      for (const [size, mql] of mediaLists) {
        if (mql.matches) {
          setScreenSize((prev) => (prev === size ? prev : size))
          return
        }
      }
      setScreenSize((prev) => (prev === 'xs' ? prev : 'xs'))
    }

    update()

    for (const [, mql] of mediaLists) {
      mql.addEventListener('change', update)
    }

    return () => {
      for (const [, mql] of mediaLists) {
        mql.removeEventListener('change', update)
      }
    }
  }, [])

  return {
    size: screenSize,
    isXs: screenSize === 'xs',
    isSm: screenSize === 'sm',
    isMd: screenSize === 'md',
    isLg: screenSize === 'lg',
    isXl: screenSize === 'xl',
    is2Xl: screenSize === '2xl',
    atLeastSm: isAtLeast(screenSize, 'sm'),
    atLeastMd: isAtLeast(screenSize, 'md'),
    atLeastLg: isAtLeast(screenSize, 'lg'),
    atLeastXl: isAtLeast(screenSize, 'xl'),
    atLeast2Xl: isAtLeast(screenSize, '2xl'),
  }
}
