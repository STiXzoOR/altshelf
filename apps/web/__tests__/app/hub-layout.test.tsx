import { screen, within } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HubLayout from '@/app/[locale]/[store]/(hub)/layout'
import type { HubRepository } from '@/data/hub-types'
import { HubChrome } from '@/modules/hub/chrome'
import { resetHub, stubHub } from '../helpers/hub.ts'
import { render } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

afterEach(() => {
  resetHub()
})

/** Every page's sidebar lists the same categories, so the layout counts them once, over the whole catalogue. */
describe('the hub’s layout', () => {
  it('counts every store’s categories, and gives the sidebar the ones worth listing', async () => {
    const categories = vi.fn<HubRepository['categories']>(() =>
      Promise.resolve([
        { id: 'utilities', count: 252 },
        { id: 'games', count: 137 },
        { id: 'photo-video', count: 18 },
        { id: 'lifestyle', count: 5 }
      ])
    )
    stubHub({ categories })

    render(
      await HubLayout({
        params: Promise.resolve({ locale: 'en-GB', store: 'pal' }),
        children: <HubChrome>x</HubChrome>
      })
    )

    expect(categories).toHaveBeenCalledWith('all')
    const group = screen.getByRole('navigation', { name: 'Categories' })
    expect(
      within(group)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual([
      ['Utilities', '/categories/utilities'],
      ['Photo & Video', '/categories/photo-video']
    ])
  })

  it('fails with its read, under a boundary that catches a layout: one above it', async () => {
    stubHub({ categories: () => Promise.reject(new Error('unreachable')) })

    // Caught here it would be kept by the edge as a sidebar with no categories (ADR 0048).
    await expect(
      HubLayout({ params: Promise.resolve({ locale: 'en-GB', store: 'pal' }), children: null })
    ).rejects.toThrow('unreachable')
    const app = join(import.meta.dirname, '../../app/[locale]/[store]')
    expect(existsSync(join(app, 'error.tsx'))).toBe(true)
    expect(existsSync(join(app, '(hub)/layout.tsx'))).toBe(true)
  })
})
