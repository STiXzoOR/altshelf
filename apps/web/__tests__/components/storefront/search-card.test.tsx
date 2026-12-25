import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { SearchCard } from '@/components/storefront/search-card'
import { render } from '../../helpers/render'

/**
 * `apps.apple.com`'s search result (spec §20.6, the search dump of 2026-09-07): one link, a white card rounded at 28
 * on the medium shadow with 16 inside, the 48px icon beside the name and the line under it, its Get at the
 * end, and under that row up to three of the phone's screenshots in thirds at 8 apart.
 */
const card = (listing = DELTA) =>
  render(<SearchCard listing={listing} href='/apps/x' label='Get' labelWords={LABEL_WORDS} revealLabel='Show' />)

const phoneOnly = {
  ...DELTA,
  app: { ...DELTA.app, screenshots: (DELTA.app.screenshots ?? []).filter((shot) => shot.device !== 'ipad') }
}

describe('a search card', () => {
  it("is apps.apple.com's search result: one link to the app, white, rounded at 28 on the medium shadow, 16 inside", () => {
    const view = card()

    expect(screen.getByRole('link', { name: /Delta/ })).toHaveAttribute('href', '/apps/x')
    expect(view.container.querySelector('[data-slot="search-card"]')).toHaveClass(
      'rounded-3xl',
      'bg-card',
      'shadow-md',
      'p-4'
    )
  })

  it('leads with the 48px lockup every page uses, and a Get of its own at its end', () => {
    const view = card()

    expect(view.container.querySelector('[data-slot="app-icon"]')).toHaveClass('size-12')
    expect(screen.getByText('Delta')).toHaveAttribute('data-slot', 'lockup-name')
    expect(screen.getByText('Classic games, one app')).toHaveAttribute('data-slot', 'lockup-subtitle')
    const get = screen.getByRole('button', { name: 'Get Delta' })
    expect(get).toHaveTextContent('Get')
    expect(get).toHaveClass('h-7.5', 'text-body', 'after:-inset-2')
    expect(view.container.querySelector('[data-slot="lockup-action"]')).toHaveClass('relative', 'z-1')
    expect(screen.getByRole('link')).not.toContainElement(get)
  })

  it("shows up to three of the phone's screenshots in thirds at 8 apart, 16 under the row, and leaves the tablet's out", () => {
    const view = card()

    const shots = view.container.querySelectorAll('[data-slot="search-card-shot"]')
    expect(shots).toHaveLength(2)
    expect(view.container.querySelector('[data-slot="search-card-shots"]')).toHaveClass('mt-4', 'grid-cols-3', 'gap-2')
    expect(shots[0]).toHaveClass('aspect-[9/19.5]', 'rounded-md', 'overflow-hidden')
    const sources = [...view.container.querySelectorAll('[data-slot="search-card-shot"] img')].map((image) =>
      image.getAttribute('src')
    )
    expect(sources.some((source) => source?.includes('delta-ipad'))).toBe(false)
  })

  it("shows the tablet's screenshots in halves when those are all the publisher sent", () => {
    const view = card({
      ...DELTA,
      app: { ...DELTA.app, screenshots: (DELTA.app.screenshots ?? []).filter((shot) => shot.device === 'ipad') }
    })

    expect(view.container.querySelector('[data-slot="search-card-shots"]')).toHaveClass('grid-cols-2')
    expect(view.container.querySelector('[data-slot="search-card-shot"]')).toHaveClass('aspect-[3/4]')
  })

  it('hides the frame of a picture that failed to load, as the App Store shows no empty frame', () => {
    // `deferred-images` marks a failed image `data-broken`; the frame around it goes with it.
    const view = card()

    expect(view.container.querySelector('[data-slot="search-card-shot"]')).toHaveClass('has-[[data-broken]]:hidden')
  })

  it('takes the first three when the publisher sent more', () => {
    const shots = (DELTA.app.screenshots ?? []).filter((shot) => shot.device !== 'ipad')
    const view = card({ ...DELTA, app: { ...DELTA.app, screenshots: [...shots, ...shots, ...shots] } })

    expect(view.container.querySelectorAll('[data-slot="search-card-shot"]')).toHaveLength(3)
  })

  it('shows no screenshots for an app with none, and none for a sensitive app', () => {
    const none = card(CLIP)
    expect(none.container.querySelector('[data-slot="search-card-shots"]')).toBeNull()
    none.unmount()

    const sensitive = card({ ...phoneOnly, app: { ...phoneOnly.app, sensitive: true } })
    expect(sensitive.container.querySelector('[data-slot="search-card-shots"]')).toBeNull()
  })

  it('shows what there is to know about the app under its name', () => {
    card(CLIP)

    expect(screen.getByText('AltStore PAL only')).toHaveAttribute('data-slot', 'lockup-label')
  })

  it("is pressable all over through the row's one link, with nothing pressable inside it", () => {
    const view = card({ ...phoneOnly, app: { ...phoneOnly.app, sensitive: true } })

    // The link's own box is the card's, and what lifts the blur stands over it rather than in it.
    expect(screen.getByRole('link')).toHaveClass('after:absolute', 'after:inset-0')
    expect(view.container.querySelector('[data-slot="search-card"]')).toHaveClass('relative')
    expect(view.container.querySelector('[data-slot="lockup"]')).toHaveClass('static')
    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument()
    expect(view.container.querySelector('a button')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = card()

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
