import { describe, expect, it } from 'vitest'
import manifest from '@/app/manifest'

describe('the web app manifest', () => {
  it('opens on its own, on the page’s own ground', () => {
    expect(manifest()).toMatchObject({
      display: 'standalone',
      theme_color: '#f5f5f7',
      background_color: '#f5f5f7'
    })
  })

  it('offers the cabinet at both install sizes, and one a launcher may cut to its own shape', () => {
    expect(manifest().icons).toEqual([
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ])
  })
})
