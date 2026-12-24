import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import manifest from '@/app/manifest'
import { INSTALL_SCREENSHOTS, picturesFrom } from '@/lib/install-screenshots'

const web = join(import.meta.dirname, '../..')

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

  it('is one app for good, whatever its first page is later, and says what kind and in which language', () => {
    expect(manifest()).toMatchObject({
      id: '/',
      scope: '/',
      lang: 'en-GB',
      dir: 'ltr',
      categories: ['utilities', 'entertainment', 'games']
    })
  })

  it('names no second way to stand, because `standalone` falls back to the same one by itself', () => {
    expect(manifest()).not.toHaveProperty('display_override')
  })

  it('opens a link in the window that is already there', () => {
    expect(manifest().launch_handler).toEqual({ client_mode: ['navigate-existing', 'auto'] })
  })

  it('has a way straight to a search, to Games and to the sources, each with its icon', () => {
    // Search has a page of its own once `/search` is there. Until then its results are where a search begins.
    const search = existsSync(join(web, 'app/[locale]/[store]/(hub)/search/page.tsx')) ? '/search' : '/apps'
    const shortcuts = manifest().shortcuts ?? []

    expect(shortcuts.map((shortcut) => [shortcut.name, shortcut.url])).toEqual([
      ['Search', search],
      ['Games', '/games'],
      ['Sources', '/sources']
    ])
    for (const icon of shortcuts.flatMap((shortcut) => shortcut.icons ?? [])) {
      expect(icon).toMatchObject({ sizes: '192x192', type: 'image/png' })
      expect(existsSync(join(web, 'public', icon.src)), icon.src).toBe(true)
    }
    expect(shortcuts.every((shortcut) => shortcut.icons?.length === 1)).toBe(true)
  })

  it('takes a shared link in the body of a request, so it is in no address and in no log of one', () => {
    expect(manifest().share_target).toEqual({
      action: '/share',
      method: 'POST',
      enctype: 'application/x-www-form-urlencoded',
      params: { title: 'title', text: 'text', url: 'url' }
    })
  })
})

describe('the pictures an install dialog shows', () => {
  it('are four of a phone and three of a desktop, each with a label', () => {
    const labels = INSTALL_SCREENSHOTS.map((shot) => shot.label)

    expect(INSTALL_SCREENSHOTS.filter((shot) => shot.screen === 'narrow')).toHaveLength(4)
    expect(INSTALL_SCREENSHOTS.filter((shot) => shot.screen === 'wide')).toHaveLength(3)
    expect(new Set(labels).size).toBe(7)
  })

  it('are described with their size, their shape and their label', () => {
    expect(picturesFrom(['today-narrow', 'today-wide'])).toEqual([
      {
        src: '/install/today-narrow.jpg',
        sizes: '780x1688',
        type: 'image/jpeg',
        form_factor: 'narrow',
        label: 'Today: a new app every day'
      },
      {
        src: '/install/today-wide.jpg',
        sizes: '1440x900',
        type: 'image/jpeg',
        form_factor: 'wide',
        label: 'Today: what is new, across every source'
      }
    ])
  })

  it('are announced only once they are taken, because one missing file loses the whole dialog', () => {
    for (const picture of manifest().screenshots ?? []) {
      expect(existsSync(join(web, 'public', picture.src)), picture.src).toBe(true)
    }
  })
})
