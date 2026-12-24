import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import AppPage from '@/app/[locale]/[store]/(hub)/apps/[bundleId]/page'
import { Lockup } from '@/components/storefront/lockup'
import { CANONICAL, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

// The product page also asks the source repository for "more from" the recommended source.
vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const FLAGGED = { ...DELTA, app: { ...DELTA.app, sensitive: true } }

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  document.documentElement.dataset['nsfw'] = 'blur'
})

afterEach(() => {
  resetHub()
  delete document.documentElement.dataset['nsfw']
})

describe('flagged artwork across the hub', () => {
  it('blurs artwork from a flagged source wherever a row appears', () => {
    // §9 binds the hub as well as a source page: a shelf and a search result show the same artwork the source
    // page does, and blurring only one of them is the same as blurring none.
    // The artwork carries an empty `alt` — it is decoration beside the name, not a second copy of it — so it is
    // found by its slot rather than by a role.
    const view = render(<Lockup listing={FLAGGED} size={56} labelWords={LABEL_WORDS} href='/apps/x' />)

    expect(view.container.querySelector('[data-slot="app-icon"]')?.closest('[data-slot="sensitive"]')).not.toBeNull()
  })

  it('leaves unflagged artwork alone', () => {
    const view = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} href='/apps/x' />)

    expect(view.container.querySelector('[data-slot="app-icon"]')?.closest('[data-slot="sensitive"]')).toBeNull()
  })

  it('offers a control to reveal one image without storing a preference', () => {
    render(
      <Lockup
        listing={FLAGGED}
        size={56}

        labelWords={LABEL_WORDS}
        href='/apps/x'
        revealLabel='Show this artwork'
      />
    )

    expect(screen.getByRole('button', { name: 'Show this artwork' })).toBeInTheDocument()
  })
})

describe('the hub notice gate', () => {
  it('opens a notice for what the recommended copy is labelled', async () => {
    const [carrier] = CANONICAL.carriers
    const listing = { ...CANONICAL.listing, app: { ...CANONICAL.listing.app, labels: ['tweaked'] as const } }
    stubHub({ canonicalApp: async () => ({ ...CANONICAL, listing, carriers: [{ ...carrier!, labels: ['tweaked'] }] }) })
    render(
      await AppPage({
        params: Promise.resolve({ locale: 'en-GB', store: 'all', bundleId: 'com.rileytestut.Delta' }),
        searchParams: Promise.resolve({})
      })
    )

    expect(await screen.findByText(/on the copy AltShelf recommends: Tweaked/)).toBeInTheDocument()
  })

  it('opens no notice for an app nobody flagged', async () => {
    render(
      await AppPage({
        params: Promise.resolve({ locale: 'en-GB', store: 'all', bundleId: 'com.rileytestut.Delta' }),
        searchParams: Promise.resolve({})
      })
    )

    expect(screen.queryByText(/labelled/)).toBeNull()
  })
})
