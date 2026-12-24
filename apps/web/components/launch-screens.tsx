import { LAUNCH_SCREENS } from '@/lib/launch-screens'

/**
 * The links iOS reads when a reader adds the site to the Home Screen.
 *
 * It looks at them only where the page says that it is an app in Apple's own old words. Next writes the name without
 * `apple-`, and with that alone the app starts white (measured on iOS 27.0, 2026-12-24, the same page with and without).
 *
 * In the layout and not in the metadata, which every page sends again to the router: this way they come once, with the
 * document. The metadata's `other` would not do for the tag either: a page that has one of its own, as a mature page
 * does, replaces the layout's.
 */
export function LaunchScreens() {
  return (
    <>
      <meta name='apple-mobile-web-app-capable' content='yes' />
      {LAUNCH_SCREENS.map((screen) => (
        <link key={screen.href.slice(8, -4)} rel='apple-touch-startup-image' href={screen.href} media={screen.media} />
      ))}
    </>
  )
}
