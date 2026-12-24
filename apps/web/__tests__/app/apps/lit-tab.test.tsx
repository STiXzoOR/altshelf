import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AppPage from '@/app/[locale]/[store]/(hub)/apps/[bundleId]/page'
import VersionsPage from '@/app/[locale]/[store]/(hub)/apps/[bundleId]/versions/page'
import { CANONICAL, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog.ts')
  return { repository: helpers.currentRepository }
})

const props = {
  params: Promise.resolve({ locale: 'en-GB', store: 'all', bundleId: 'com.rileytestut.Delta' }),
  searchParams: Promise.resolve({})
}

const PAGES = [
  ['page', () => AppPage(props)],
  ['versions', () => VersionsPage(props)]
] as const

const BARS = [
  ['an iPhone’s bar', 'phone', 390],
  ['an iPad’s bar', 'tablet', 1024],
  ['a desktop’s sidebar', 'desktop', 1440]
] as const

afterEach(() => {
  resetHub()
})

/** What `/games` lists is what the index run put in the category, whatever a feed or the way there says. */
describe.each(PAGES)('the tab an app’s %s lights', (_page, open) => {
  it.each(BARS)('is Games for a game and Apps for any other, in %s', async (_bar, device, width) => {
    stubMatchMediaAtWidth(width)
    const lit = async (category: string | undefined) => {
      const { category: _own, ...app } = CANONICAL
      stubHub({ canonicalApp: () => Promise.resolve(category === undefined ? app : { ...app, category }) })
      const view = render(await open(), { device })
      const bar = screen.getAllByRole('navigation')[0]!
      const current = within(bar)
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page')
        .map((link) => link.textContent)
      view.unmount()
      return current
    }

    expect(await lit('games')).toEqual(['Games'])
    // The listing of its own feed still says games.
    expect(await lit('utilities')).toEqual(['Apps'])
    expect(await lit(undefined)).toEqual(['Apps'])
  })
})
