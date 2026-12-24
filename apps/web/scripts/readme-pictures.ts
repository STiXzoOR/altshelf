/**
 * The pictures of the repository's README: what they show, and when one may not be taken.
 *
 * `capture-pages.ts --readme` takes them into `docs/readme/`, under the names here, so the README never changes when they
 * are taken again.
 */
import type { DeviceScreen } from '../__e2e-tests__/support/device-classes.ts'

/** For all of them together. Whoever opens the repository loads half: one scheme's. */
export const MOST_BYTES = 1_500_000

export const SCHEMES = ['light', 'dark'] as const

interface ReadmePicture {
  name: string
  path: string
  device: DeviceScreen['name']
}

/** Official and vouched-for sources: their artwork is the first anybody sees of AltShelf, and none of it is mature. */
const README_PICTURES: readonly ReadmePicture[] = [
  { name: 'today-desktop', path: '/', device: 'desktop' },
  { name: 'app-desktop', path: '/apps/com.rileytestut.Delta', device: 'desktop' },
  { name: 'today-iphone', path: '/', device: 'phone' },
  { name: 'app-iphone', path: '/apps/com.rileytestut.Clip', device: 'phone' },
  { name: 'search-iphone', path: '/apps?q=altstore', device: 'phone' },
  { name: 'sources-iphone', path: '/sources?trust=official', device: 'phone' }
]

export const README_FILES = README_PICTURES.flatMap((picture) =>
  SCHEMES.map((scheme) => ({ ...picture, scheme, name: `${picture.name}-${scheme}.webp` }))
)

interface PictureFacts {
  address: string
  isLoaded: boolean
  isBroken: boolean
}

export interface PageFacts {
  /** The parts on screen that say they are not finished. */
  busy: string[]
  /** The images on screen. One further down is not on the picture, and may never load. */
  pictures: PictureFacts[]
}

/**
 * Reads the page it runs in. It is sent to the browser as text, so it can use nothing from outside itself.
 *
 * `data-broken` is the site's own mark on an image that failed, which it hides, so the picture alone would not show it.
 */
export function readPage(): PageFacts {
  const isOnScreen = (element: Element): boolean => {
    const box = element.getBoundingClientRect()
    const isDrawn = box.width > 0 && box.height > 0
    return isDrawn && box.bottom > 0 && box.right > 0 && box.top < window.innerHeight && box.left < window.innerWidth
  }
  const busy = document.querySelectorAll('[aria-busy="true"], [data-slot="spinner"], [data-slot="skeleton"]')

  return {
    busy: [...busy].filter(isOnScreen).map((part) => part.getAttribute('data-slot') ?? part.tagName.toLowerCase()),
    pictures: [...document.images].filter(isOnScreen).map((image) => {
      const isLoaded = image.complete && image.naturalWidth > 0
      const hasFailed = image.complete && image.naturalWidth === 0 && image.hasAttribute('src')

      return {
        address: image.currentSrc || (image.dataset['src'] ?? ''),
        isLoaded,
        isBroken: hasFailed || image.dataset['broken'] !== undefined
      }
    })
  }
}

export const stillLoading = (page: PageFacts): string[] => [
  ...page.busy,
  ...page.pictures.filter((picture) => !picture.isLoaded && !picture.isBroken).map((picture) => picture.address)
]

export const brokenPictures = (page: PageFacts): string[] =>
  page.pictures.filter((picture) => picture.isBroken).map((picture) => picture.address)

interface WeighedFile {
  name: string
  bytes: number
}

/** What the files weigh together, in bytes, or an error that says which to look at. */
export function weigh(files: readonly WeighedFile[]): number {
  const total = files.reduce((sum, file) => sum + file.bytes, 0)
  if (total > MOST_BYTES) {
    const each = files.map((file) => `  ${file.name}  ${file.bytes}`).join('\n')
    throw new Error(`The pictures weigh ${total} bytes together, and may weigh ${MOST_BYTES}:\n${each}`)
  }

  return total
}
