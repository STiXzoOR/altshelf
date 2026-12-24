import { LAUNCH_SCREENS } from '@/lib/launch-screens'

/**
 * The links iOS reads when a reader adds the site to the Home Screen.
 *
 * In the layout and not in the metadata, which every page sends again to the router: this way they come once, with the
 * document.
 */
export function LaunchScreens() {
  return LAUNCH_SCREENS.map((screen) => (
    <link key={screen.href.slice(8, -4)} rel='apple-touch-startup-image' href={screen.href} media={screen.media} />
  ))
}
