import type { MetadataRoute } from 'next'
import { picturesFrom, TAKEN } from '@/lib/install-screenshots'
import { GAMES_HREF } from '@/modules/shell/tabs'

/** Where a search begins. `/search` once that page is there; `manifest.test.ts` says when. */
const SEARCH = '/apps'

const shortcut = (name: string, url: string, picture: string) => ({
  name,
  url,
  icons: [{ src: `/icons/shortcut-${picture}.png`, sizes: '192x192', type: 'image/png' }]
})

/**
 * What a device saves when a reader installs the site.
 *
 * The icons are generated from the cabinet mark by `scripts/brand-assets.ts` (milestone 4e, Task 10). The maskable one
 * reaches every edge, because a launcher cuts it to its own shape.
 *
 * iOS reads the names, `start_url`, `scope`, `id`, `display`, `icons` and `theme_color`, and nothing else here (MDN's
 * compatibility data, December 2026). Its launch screens are links in the layout. `categories` is for app stores that
 * list web apps; no browser reads it.
 */
export default function manifest(): MetadataRoute.Manifest {
  const pictures = picturesFrom(TAKEN)

  return {
    // For good: a browser knows the installed app by it, so `start_url` can change and it stays the same app.
    id: '/',
    name: 'AltShelf',
    short_name: 'AltShelf',
    description: 'Every AltStore source, on one shelf.',
    lang: 'en-GB',
    dir: 'ltr',
    categories: ['utilities', 'entertainment', 'games'],
    start_url: '/',
    scope: '/',
    display: 'standalone',
    launch_handler: { client_mode: ['navigate-existing', 'auto'] },
    background_color: '#f5f5f7',
    theme_color: '#f5f5f7',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ],
    shortcuts: [
      shortcut('Search', SEARCH, 'search'),
      shortcut('Games', GAMES_HREF, 'games'),
      shortcut('Sources', '/sources', 'sources')
    ],
    ...(pictures.length === 0 ? {} : { screenshots: pictures }),
    // In the body and not in the address, which would be logged and counted. The service worker answers it on the device
    // (`lib/worker/share.ts`); without one it reaches our server, which reads none of it.
    share_target: {
      action: '/share',
      method: 'POST',
      enctype: 'application/x-www-form-urlencoded',
      params: { title: 'title', text: 'text', url: 'url' }
    }
  }
}
