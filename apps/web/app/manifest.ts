import type { MetadataRoute } from 'next'

/**
 * What a phone saves when a reader adds the site to their home screen.
 *
 * The icon is the placeholder mark. Milestone 7 draws the real one and replaces this file's `src`; the file
 * exists now so that replacement is one line rather than a new route.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AltShelf',
    short_name: 'AltShelf',
    description: 'Every AltStore source, on one shelf.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#00787c',
    icons: [{ src: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' }]
  }
}
