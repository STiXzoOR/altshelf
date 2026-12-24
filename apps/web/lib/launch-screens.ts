/**
 * What iOS shows while the installed app starts: the mark on the page's ground (redesign plan, Task 58a).
 *
 * iOS takes none of it from the manifest. It wants a picture for the exact screen, and shows a white one where there is
 * none, which in the dark is a flash. `scripts/launch-screens.ts` draws them.
 *
 * Every screen an iPhone or an iPad with iOS 18 or later has. An iPad opens an app the way it is held; an iPhone on its
 * side is left out, because it is rarely opened that way and it would be another twenty-two pictures.
 */
interface Screen {
  /** In points, upright. */
  width: number
  height: number
  scale: 2 | 3
}

export interface LaunchScreen extends Screen {
  href: string
  /** What iOS picks it by. `width` and `height` are the picture's, in pixels. */
  media: string
  scheme: 'light' | 'dark'
}

const IPHONES: readonly Screen[] = [
  { width: 375, height: 667, scale: 2 },
  { width: 414, height: 896, scale: 2 },
  { width: 414, height: 896, scale: 3 },
  { width: 375, height: 812, scale: 3 },
  { width: 390, height: 844, scale: 3 },
  { width: 428, height: 926, scale: 3 },
  { width: 393, height: 852, scale: 3 },
  { width: 430, height: 932, scale: 3 },
  { width: 402, height: 874, scale: 3 },
  { width: 420, height: 912, scale: 3 },
  { width: 440, height: 956, scale: 3 }
]

const IPADS: readonly Screen[] = [
  { width: 744, height: 1133, scale: 2 },
  { width: 768, height: 1024, scale: 2 },
  { width: 810, height: 1080, scale: 2 },
  { width: 820, height: 1180, scale: 2 },
  { width: 834, height: 1112, scale: 2 },
  { width: 834, height: 1194, scale: 2 },
  { width: 834, height: 1210, scale: 2 },
  { width: 1024, height: 1366, scale: 2 },
  { width: 1032, height: 1376, scale: 2 }
]

const SCHEMES = ['light', 'dark'] as const

function launchScreen(screen: Screen, scheme: LaunchScreen['scheme'], isOnItsSide: boolean): LaunchScreen {
  const across = screen.width * screen.scale
  const down = screen.height * screen.scale
  // The one iPhone size that came with two densities.
  const density = screen.width === 414 ? `-${screen.scale}x` : ''

  return {
    href: `/splash/${screen.width}x${screen.height}${density}${isOnItsSide ? '-landscape' : ''}-${scheme}.png`,
    // `device-width` is the upright one, however the iPad is held.
    media: [
      `(device-width: ${screen.width}px)`,
      `(device-height: ${screen.height}px)`,
      `(-webkit-device-pixel-ratio: ${screen.scale})`,
      `(orientation: ${isOnItsSide ? 'landscape' : 'portrait'})`,
      `(prefers-color-scheme: ${scheme})`
    ].join(' and '),
    width: isOnItsSide ? down : across,
    height: isOnItsSide ? across : down,
    scale: screen.scale,
    scheme
  }
}

export const LAUNCH_SCREENS: readonly LaunchScreen[] = SCHEMES.flatMap((scheme) => [
  ...IPHONES.map((screen) => launchScreen(screen, scheme, false)),
  ...IPADS.flatMap((screen) => [launchScreen(screen, scheme, false), launchScreen(screen, scheme, true)])
])
