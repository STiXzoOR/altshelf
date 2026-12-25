import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import About from '@/app/[locale]/[store]/(hub)/about/page'
import Apps from '@/app/[locale]/[store]/(hub)/apps/page'
import Category from '@/app/[locale]/[store]/(hub)/categories/[category]/[[...list]]/page'
import Emulators from '@/app/[locale]/[store]/(hub)/games/emulators/page'
import Games from '@/app/[locale]/[store]/(hub)/games/page'
import Guide from '@/app/[locale]/[store]/(hub)/guide/page'
import News from '@/app/[locale]/[store]/(hub)/news/page'
import Search from '@/app/[locale]/[store]/(hub)/search/page'
import Sources from '@/app/[locale]/[store]/(hub)/sources/page'
import Status from '@/app/[locale]/[store]/(hub)/status/page'
import { resetHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { renderPage } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = {
  params: Promise.resolve({ locale: 'en-GB', store: 'all', category: 'utilities' }),
  searchParams: Promise.resolve({})
}

beforeEach(() => stubMatchMediaAtWidth(390))
afterEach(() => resetHub())

/** The store pill at the title's end (the plan's amendment 39), on the pages whose apps the store decides. */
describe('the store pill in a page’s title', () => {
  it.each([
    ['Apps', () => Apps(page)],
    ['Games', () => Games(page)],
    ['Emulators', () => Emulators(page)],
    ['Utilities', () => Category(page)],
    ['Sources', () => Sources(page)],
    ['Search', () => Search(page)]
  ])('is on %s', async (title, build) => {
    await renderPage(await build(), { device: 'phone' })
    const pill = screen.getByRole('button', { name: 'Store: Every store' })

    expect(pill.closest('[data-slot="page-title-row"]')).toContainElement(
      screen.getByRole('heading', { level: 1, name: title })
    )
  })

  it.each([
    ['News', () => News(page)],
    ['About', () => About(page)],
    ['How installing works', () => Guide(page)],
    ['Source health', () => Status(page)]
  ])('is not on %s, which the approved design leaves without', async (_title, build) => {
    await renderPage(await build(), { device: 'phone' })

    expect(document.querySelector('[data-slot="page-title"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="page-title-accessory"]')).toBeNull()
  })
})
