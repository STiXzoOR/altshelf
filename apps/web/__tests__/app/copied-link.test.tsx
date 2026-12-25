import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HubAppPage from '@/app/[locale]/[store]/(hub)/apps/[bundleId]/page'
import SourceAppPage from '@/app/[locale]/[store]/(hub)/sources/[slug]/apps/[bundleId]/page'
import SourcePage from '@/app/[locale]/[store]/(hub)/sources/[slug]/page'
import { BUNDLE_ID, SLUG } from '../helpers/catalog'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../helpers/catalog')
  return { repository: helpers.currentRepository }
})

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

/** The link a header copies is the page in the reader's language, as the one the Get panel copies is. */
const PAGES = [
  { name: 'an app', path: `/apps/${BUNDLE_ID}`, show: HubAppPage },
  { name: 'a source', path: `/sources/${SLUG}`, show: SourcePage },
  { name: 'a source’s app', path: `/sources/${SLUG}/apps/${BUNDLE_ID}`, show: SourceAppPage }
]

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

describe('the link a header copies', () => {
  for (const page of PAGES) {
    it.each([
      ['en-GB', ''],
      ['de', '/de']
    ])(`is ${page.name}’s own address in %s`, async (locale, prefix) => {
      const user = userEvent.setup()
      const params = Promise.resolve({ locale, store: 'all', slug: SLUG, bundleId: BUNDLE_ID })
      render(await page.show({ params, searchParams: Promise.resolve({}) }))

      await user.click(screen.getByRole('button', { name: 'Copy link' }))

      expect(await navigator.clipboard.readText()).toBe(`https://altshelf.app${prefix}${page.path}`)
    })
  }
})
