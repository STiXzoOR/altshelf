import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { HeroCard } from '@/components/storefront/hero-card'
import { render } from '../../helpers/render'

/**
 * `apps.apple.com`'s expanded-media card (§20.6), read from the grouping page's DOM on 2026-09-06: the tint as the
 * ground, the picture at the card's height at its own ratio pinned to the inline end, a masked backdrop blur under
 * the words, the words at the foot, a hairline and the lockup. No frosted band and no chin.
 */
const card = () => render(<HeroCard listing={DELTA} eyebrow='New app' actionLabel='View' href='/apps/delta' />)

describe('hero-card', () => {
  it('is one link over the whole card rather than several inside it', () => {
    const view = card()

    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(view.container.querySelectorAll('button')).toHaveLength(0)
  })

  it("is the App Store's `.container`: the tint, radius 17 from sm, a hairline border, no shadow", () => {
    const view = card()
    const ground = view.container.querySelector('[data-slot="hero-card-ground"]') as HTMLElement

    // 390 × 520 full-bleed and square-cornered on a phone, 554 × 729 on a tablet, 1100 × 538 from lg.
    expect(ground).toHaveClass('bg-tint', 'aspect-3/4', 'lg:aspect-[1100/540]', 'rounded-none', 'sm:rounded-xl')
    // The phone's card has no border; from sm it is `1px solid rgba(0,0,0,.1)`, white .1 in the dark scheme.
    expect(ground).toHaveClass('border-0', 'sm:border', 'border-black/10', 'dark:border-white/10', 'overflow-hidden')
    expect(ground).not.toHaveClass('shadow-sm', 'lg:shadow-md', 'max-h-150')
    expect(ground.style.getPropertyValue('--tint')).not.toBe('')
  })

  it('never crops the screenshot: at the card’s height at its own width, pinned to the inline end from lg, centred below', () => {
    const view = card()
    const picture = view.container.querySelector('[data-slot="hero-card-picture"]')
    const art = view.container.querySelector('[data-slot="hero-card-art"]')

    // `.image-container.pinned-to-horizontal-end .artwork-component img { height: 100%; inset-inline-end: 0; width: auto }`
    expect(picture).toHaveClass('absolute', 'inset-0', 'flex', 'justify-center')
    expect(art).toHaveClass('h-full', 'w-auto', 'max-w-none', 'lg:ms-auto')
    expect(art).not.toHaveClass('object-cover', 'object-top', 'lg:object-center')
    expect(art?.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.screenshots?.[0]?.url ?? ''))
    // The width the picture renders at, from the shot's own ratio at each card height: 1170 × 2532 at 538, 699 and
    // 520 tall — not the column's 1100, which fetched a 1200px file for a 249px picture.
    expect(art).toHaveAttribute('sizes', '(min-width: 1000px) 249px, (min-width: 484px) 323px, 241px')
  })

  it("paints the App Store's `.gradient` under the words and nothing else over the picture", () => {
    const view = card()
    const gradient = view.container.querySelector('[data-slot="hero-card-gradient"]')

    // A 40px backdrop blur painted with the tint at a quarter from the words' corner, masked to that corner.
    expect(gradient).toHaveClass('hero-gradient', 'absolute', 'inset-0')
    expect(view.container.querySelector('[data-slot="feature-card-protection"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="hero-card-protection"]')).toBeNull()
    expect(view.container.querySelector('.bg-black\\/20')).toBeNull()
  })

  it('places the words as `.metadata-container`: 40 % wide at 40 / 40 from xl, half at 20 / 20 from lg, full and centred below', () => {
    const view = card()
    const words = view.container.querySelector('[data-slot="hero-card-words"]')

    expect(words).toHaveClass('absolute', 'bottom-0', 'start-0', 'w-full', 'px-5', 'pb-5', 'text-center', 'text-pretty')
    expect(words).toHaveClass('lg:w-1/2', 'lg:text-start', 'xl:w-2/5', 'xl:ps-10', 'xl:pe-0', 'xl:pb-10')
  })

  it('sets the eyebrow at the tall callout, the title at 34 from lg, the subtitle at 13 / 18, all in the on-dark alphas', () => {
    const view = card()
    const eyebrow = view.container.querySelector('[data-slot="hero-card-eyebrow"]')
    const title = view.container.querySelector('[data-slot="hero-card-title"]')
    const subtitle = view.container.querySelector('[data-slot="hero-card-subtitle"]')

    // `.eyebrow`: `--callout-emphasized-tall` (12 / 17 semibold) at white .64, 8 under from lg and 4 below.
    expect(eyebrow).toHaveClass(
      'text-callout',
      'leading-4.25',
      'font-semibold',
      'uppercase',
      'text-white/64',
      'mb-1',
      'lg:mb-2'
    )
    expect(eyebrow).toHaveTextContent('New app')
    // The title at 34 / 40 bold from lg and `title-1` below, white .92.
    expect(title).toHaveClass('text-title-1', 'lg:text-header', 'font-bold', 'text-white/92')
    expect(title).not.toHaveClass('mt-1')
    // `.subtitle`: 13 / 18 at white .64, 8 above.
    expect(subtitle).toHaveClass('mt-2', 'text-headline', 'leading-4.5', 'text-white/64')
  })

  it('makes the name the heading and leaves the eyebrow as ordinary text', () => {
    render(<HeroCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' level={3} />)

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Delta')
    expect(screen.queryByRole('heading', { name: 'Games' })).toBeNull()
  })

  it('sets the lockup after a hairline: 20 above, 20 of padding, the 64px icon, the words at 15 / 20, the 34px glass pill', () => {
    const view = card()
    const lockup = view.container.querySelector('[data-slot="hero-card-lockup"]') as HTMLElement

    // `.lockup-container`: `border-top: 1px solid --systemQuaternary-onDark` (white .1), margin-top 20, padding-top 20,
    // max-width 350 from lg; below lg the width is the words' and the padding 20 / 0 / 10, left-aligned.
    expect(lockup).toHaveClass('mt-5', 'flex', 'w-full', 'items-center', 'gap-4', 'border-t', 'border-white/10', 'pt-5')
    expect(lockup).toHaveClass('pb-2.5', 'text-start', 'lg:max-w-87.5', 'lg:pb-0')
    expect(lockup.querySelector('[data-slot="app-icon"]')).toHaveClass('size-16')
    expect(lockup.querySelector('[data-slot="app-icon"]')).not.toHaveClass('size-12')
    expect(lockup.querySelector('[data-slot="hero-card-lockup-words"]')).toHaveClass('min-w-0', 'flex-1')
    expect(lockup.querySelector('[data-slot="hero-card-lockup-name"]')).toHaveClass(
      'line-clamp-2',
      'text-title-3',
      'font-semibold'
    )
    expect(lockup.querySelector('[data-slot="hero-card-lockup-line"]')).toHaveClass('text-headline', 'text-white/64')
    // `.get-button.transparent`: 15 / 20 bold on white .25, 7 × 16.
    // `.get-button.transparent-on-light`, black at a quarter (2026-09-07): a feed's art is light as often as not, and
    // white at a quarter over light art put the View at 2.25.
    expect(lockup.querySelector('[data-slot="hero-card-action"]')).toHaveClass('rounded-full', 'bg-black/25', 'h-8.5')
    expect(lockup.querySelector('[data-slot="hero-card-action"]')).not.toHaveClass('bg-white/25')
    expect(lockup.querySelector('[data-slot="hero-card-action"]')).toHaveTextContent('View')
  })

  it("loads its picture eagerly when it is the page's first card, which is the largest paint above the fold", () => {
    const view = render(<HeroCard listing={DELTA} eyebrow='New app' actionLabel='View' href='/apps/delta' priority />)
    const art = view.container.querySelector('[data-slot="hero-card-art"]')

    expect(art).toHaveAttribute('fetchpriority', 'high')
    expect(art).not.toHaveAttribute('loading', 'lazy')
    expect(card().container.querySelector('[data-slot="hero-card-art"]')).toHaveAttribute('loading', 'lazy')
  })

  it('carries no store attribute, because the store is applied by the server (ADR 0043)', () => {
    const view = card()

    expect(view.container.querySelector('[data-slot="hero-card"]')).not.toHaveAttribute('data-stores')
  })

  it('puts the icon where the picture would be when the publisher published no screenshots', () => {
    const view = render(<HeroCard listing={PROVENANCE} eyebrow='Games' actionLabel='View' href='/apps/provenance' />)
    const ground = view.container.querySelector('[data-slot="hero-card-ground"]') as HTMLElement

    expect(view.container.querySelector('[data-slot="hero-card-art"]')).toBeNull()
    expect(ground.style.getPropertyValue('--tint')).not.toBe('')
    expect(
      view.container.querySelector('[data-slot="hero-card-picture"] [data-slot="app-icon"][data-size="hero"]')
    ).not.toBeNull()
  })

  it('sets no colour when the publisher gave none, so the key colour is the ground', () => {
    const view = render(<HeroCard listing={CLIP} eyebrow='Utilities' actionLabel='View' href='/apps/clip' />)
    const ground = view.container.querySelector('[data-slot="hero-card-ground"]') as HTMLElement

    expect(ground.style.getPropertyValue('--tint')).toBe('')
  })

  it('keeps a flagged source’s screenshot behind the blur a reader lifts', () => {
    const flagged = { ...DELTA, app: { ...DELTA.app, sensitive: true } }
    const view = render(<HeroCard listing={flagged} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

    expect(view.container.querySelector('[data-slot="sensitive"] [data-slot="hero-card-art"]')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    const view = card()
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the hero card edge to edge (2026-09-07)', () => {
  const SHOTS = [
    {
      device: 'iphone',
      url: 'https://raw.githubusercontent.com/example/altsource/main/delta-1.png',
      width: 1170,
      height: 2532
    },
    {
      device: 'iphone',
      url: 'https://raw.githubusercontent.com/example/altsource/main/delta-2.png',
      width: 1170,
      height: 2532
    }
  ] as const
  const twoShots = { ...DELTA, app: { ...DELTA.app, screenshots: SHOTS } }

  it('paints the first screenshot blurred to cover the card as its own wash, over the tint, so no flat colour is left', () => {
    const view = card()
    const fill = view.container.querySelector('[data-slot="hero-card-fill"]')

    // Apple's editorial art covers its card; a feed's screenshot left 78 % of ours flat tint at 1440.
    expect(fill).toHaveClass('hero-fill', 'object-cover')
    expect(fill?.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.screenshots?.[0]?.url ?? ''))
    expect(fill).toHaveAttribute('alt', '')
  })

  it('stands a second screenshot beside the first from lg when the app has one, and never below', () => {
    const view = render(<HeroCard listing={twoShots} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
    const arts = [...view.container.querySelectorAll('[data-slot="hero-card-art"]')]

    expect(arts).toHaveLength(2)
    expect(arts[1]?.getAttribute('src')).toContain(encodeURIComponent(SHOTS[1].url))
    expect(arts[1]).toHaveClass('hidden', 'lg:block')
    expect(arts[0]).not.toHaveClass('hidden')
  })

  it('shows one screenshot when the app has one', () => {
    const oneShot = { ...DELTA, app: { ...DELTA.app, screenshots: [SHOTS[0]] } }
    const view = render(<HeroCard listing={oneShot} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

    expect(view.container.querySelectorAll('[data-slot="hero-card-art"]')).toHaveLength(1)
  })

  it('fills with the icon blurred when the publisher published no screenshots, as the product icon glows', () => {
    const view = render(<HeroCard listing={PROVENANCE} eyebrow='Games' actionLabel='View' href='/apps/provenance' />)
    const fill = view.container.querySelector('[data-slot="hero-card-fill"]')

    expect(fill).toHaveClass('hero-fill')
    expect(fill?.getAttribute('src')).toContain(encodeURIComponent(PROVENANCE.app.iconUrl ?? ''))
    expect(view.container.querySelector('[data-slot="hero-card-art"]')).toBeNull()
  })
})
