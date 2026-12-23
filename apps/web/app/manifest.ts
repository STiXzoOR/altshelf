import type { MetadataRoute } from 'next'

/**
 * What a phone saves when a reader adds the site to their home screen.
 *
 * The icons are generated from the cabinet mark by `scripts/brand-assets.ts` (milestone 4e, Task 10). The maskable one
 * reaches every edge, because a launcher cuts it to its own shape.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AltShelf',
    short_name: 'AltShelf',
    description: 'Every AltStore source, on one shelf.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f5f7',
    theme_color: '#f5f5f7',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  }
}
