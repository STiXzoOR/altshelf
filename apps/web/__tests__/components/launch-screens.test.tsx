import { expect, it } from 'vitest'
import { LaunchScreens } from '@/components/launch-screens'
import { LAUNCH_SCREENS } from '@/lib/launch-screens'
import { renderOnServer } from '../helpers/render'

it('has iOS use the launch screens, which it does only for a page that says it is an app in its old words', () => {
  const html = renderOnServer(<LaunchScreens />)

  expect(html).toContain('<meta name="apple-mobile-web-app-capable" content="yes"/>')
  expect(html.match(/rel="apple-touch-startup-image"/g)).toHaveLength(LAUNCH_SCREENS.length)
})
