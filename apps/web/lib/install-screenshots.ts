/**
 * The pictures an install dialog shows on Android and in desktop Chrome, of the built site's own pages.
 *
 * `scripts/install-screenshots.ts` takes them and writes down which it took. The manifest announces those and no others:
 * Chrome leaves out a dialog's pictures when one of them is not there.
 */
import type { MetadataRoute } from 'next'
import taken from './install-screenshots.json' with { type: 'json' }

type Picture = NonNullable<MetadataRoute.Manifest['screenshots']>[number]

interface InstallScreen {
  width: number
  height: number
  scale: number
}

/** One shape for each kind, because Chrome shows only pictures of the same shape beside each other. */
export const SCREENS: Readonly<Record<'narrow' | 'wide', InstallScreen>> = {
  narrow: { width: 390, height: 844, scale: 2 },
  wide: { width: 1440, height: 900, scale: 1 }
}

interface InstallScreenshot {
  name: string
  path: string
  screen: keyof typeof SCREENS
  /** What a screen reader says for it. The manifest is in one language, which is the site's own. */
  label: string
}

export const INSTALL_SCREENSHOTS: readonly InstallScreenshot[] = [
  { name: 'today-narrow', path: '/', screen: 'narrow', label: 'Today: a new app every day' },
  { name: 'app-narrow', path: '/apps/com.rileytestut.Delta', screen: 'narrow', label: 'An app, and Get' },
  { name: 'games-narrow', path: '/games', screen: 'narrow', label: 'Games and emulators' },
  { name: 'sources-narrow', path: '/sources', screen: 'narrow', label: 'Every source, in one list' },
  { name: 'today-wide', path: '/', screen: 'wide', label: 'Today: what is new, across every source' },
  { name: 'apps-wide', path: '/apps', screen: 'wide', label: 'Apps, by category' },
  {
    name: 'app-wide',
    path: '/apps/com.rileytestut.Delta',
    screen: 'wide',
    label: 'An app, with its screenshots and versions'
  }
]

/** The names of the pictures there are. */
export const TAKEN: readonly string[] = taken

export const picturesFrom = (names: readonly string[]): Picture[] =>
  INSTALL_SCREENSHOTS.filter((shot) => names.includes(shot.name)).map((shot) => {
    const screen = SCREENS[shot.screen]

    return {
      src: `/install/${shot.name}.jpg`,
      sizes: `${screen.width * screen.scale}x${screen.height * screen.scale}`,
      type: 'image/jpeg',
      form_factor: shot.screen,
      label: shot.label
    }
  })
