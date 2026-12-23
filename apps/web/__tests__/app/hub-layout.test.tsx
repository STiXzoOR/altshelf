import { screen, within } from '@testing-library/react'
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
})
