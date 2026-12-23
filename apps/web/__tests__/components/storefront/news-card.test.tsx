import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, LABEL_WORDS, NEWS } from '@altshelf/constants/test-support/catalog'
import { Lockup } from '@/components/storefront/lockup'
import { NewsCard } from '@/components/storefront/news-card'
import { render } from '../../helpers/render'

/** One item from a source's news feed. */

const [WITH_LINK, WITHOUT_LINK] = NEWS

describe('news-card', () => {
  it('is one link over the whole card when the item goes somewhere', () => {
    render(<NewsCard item={WITH_LINK!} />)

    const link = screen.getByRole('link')

    expect(link).toHaveAttribute('href', WITH_LINK!.url)
    expect(link).toHaveAttribute('data-slot', 'news-card-link')
  })

  it('is not a link at all when the publisher gave no destination', () => {
    render(<NewsCard item={WITHOUT_LINK!} />)

    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText(WITHOUT_LINK!.title)).toBeInTheDocument()
  })

  it('shows the date it was given rather than formatting one itself', () => {
    // The component has no locale. §18: the page formats, the component renders words.
    render(<NewsCard item={WITH_LINK!} />)

    expect(screen.getByText('2 September 2026')).toBeInTheDocument()
  })

  it('declares the width its artwork will be painted at', () => {
    const view = render(<NewsCard item={WITH_LINK!} />)

    expect(view.container.querySelector('img')).toHaveAttribute('sizes')
  })

  it('opens an outside link safely', () => {
    // A publisher's URL is a third party's. `noreferrer` goes with `noopener` because the tab it opens can
    // otherwise read where it came from.
    render(<NewsCard item={WITH_LINK!} />)

    expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('has no axe violations', async () => {
    const view = render(<NewsCard item={WITH_LINK!} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** `apps.apple.com`'s event card (§20.6): the date above the card, the words over the media, the app in the chin. */
  describe('as the event card', () => {
    it("paints the item's tint as the media's ground through the tint pair", () => {
      const view = render(<NewsCard item={WITH_LINK!} />)
      const media = view.container.querySelector('[data-slot="news-card-media"]') as HTMLElement

      expect(media).toHaveClass('bg-tint', 'text-white')
      // Through `tintPair`, which since 2026-09-07 darkens until white reads on the transparent pill over it, so the
      // published purple leaves here a step darker than it arrived.
      expect(media.style.getPropertyValue('--tint')).toMatch(/^oklch\(0\.[0-4]\d* 0\.18 290\)$/)
    })

    it('sets no colour when the publisher gave none, so the key colour is the ground', () => {
      const view = render(<NewsCard item={WITHOUT_LINK!} />)
      const media = view.container.querySelector('[data-slot="news-card-media"]') as HTMLElement

      expect(media.style.getPropertyValue('--tint')).toBe('')
    })

    it('is sixteen by nine with or without artwork, so a shelf of them reads as one row of cards', () => {
      const { imageUrl: _image, ...bare } = WITH_LINK!
      const withArt = render(<NewsCard item={WITH_LINK!} />)
      const withoutArt = render(<NewsCard item={bare} />)

      expect(withArt.container.querySelector('[data-slot="news-card-media"]')).toHaveClass('aspect-video')
      expect(withoutArt.container.querySelector('[data-slot="news-card-media"]')).toHaveClass('aspect-video')
      expect(withoutArt.container.querySelector('[data-slot="news-card-image"]')).toBeNull()
    })

    it('puts the date above the card in the key colour, as the App Store sets "Happening now"', () => {
      const view = render(<NewsCard item={WITH_LINK!} />)
      const date = view.container.querySelector('[data-slot="news-card-date"]')
      const body = view.container.querySelector('[data-slot="news-card-body"]')

      expect(date).toHaveClass('text-callout', 'font-semibold', 'uppercase', 'text-primary')
      expect(body?.contains(date)).toBe(false)
    })

    it("lays the words over the media’s foot as the App Store's event card does: the title at 17 regular, the caption at 12 semibold", () => {
      const view = render(<NewsCard item={WITH_LINK!} />)

      expect(view.container.querySelector('[data-slot="news-card-image"]')).toHaveClass('object-cover')
      expect(view.container.querySelector('[data-slot="news-card-title"]')).toHaveClass('text-title-2', 'font-normal')
      expect(view.container.querySelector('[data-slot="news-card-title"]')).not.toHaveClass('font-semibold')
      expect(view.container.querySelector('[data-slot="news-card-caption"]')).toHaveClass(
        'text-callout',
        'font-semibold',
        'line-clamp-1'
      )
      expect(view.container.querySelector('[data-slot="news-card-shade"]')).toHaveClass(
        'from-transparent',
        'to-black/80'
      )
    })

    it("keeps its chin at the App Store's 72px: 12px around a 48px lockup", () => {
      const view = render(<NewsCard item={WITH_LINK!} app={<p>row</p>} />)

      expect(view.container.querySelector('[data-slot="news-card-app"]')).toHaveClass('px-3', 'py-3')
      expect(view.container.querySelector('[data-slot="news-card-app"]')).not.toHaveClass('px-4')
    })

    it("is the App Store's card: white, rounded at 17 on the small shadow, in both schemes", () => {
      const view = render(<NewsCard item={WITH_LINK!} />)

      expect(view.container.querySelector('[data-slot="news-card-body"]')).toHaveClass(
        'rounded-xl',
        'bg-card',
        'shadow-sm'
      )
      expect(view.container.querySelector('[data-slot="news-card-body"]')).not.toHaveClass(
        'rounded-2xl',
        'dark:shadow-none',
        'aspect-4/5'
      )
    })

    it('renders the app the item is about in the chin under the media, outside the link', () => {
      const view = render(<NewsCard item={WITH_LINK!} app={<div data-testid='the-row'>Delta</div>} />)
      const row = screen.getByTestId('the-row')
      const chin = view.container.querySelector('[data-slot="news-card-app"]')

      expect(chin).toContainElement(row)
      expect(chin).toHaveClass('px-3', 'py-3')
      expect(view.container.querySelector('[data-slot="news-card-body"]')?.contains(chin)).toBe(true)
      expect(row.closest('a')).toBeNull()
    })

    it('shows its app as a lockup', () => {
      const view = render(
        <NewsCard
          item={WITH_LINK!}
          app={<Lockup listing={DELTA} size={48} pill='View' labelWords={LABEL_WORDS} href='/apps/delta' />}
        />
      )
      const chin = view.container.querySelector('[data-slot="news-card-app"]')

      expect(chin?.querySelector('[data-slot="lockup"]')).toHaveAttribute('href', '/apps/delta')
      expect(chin?.querySelector('[data-slot="app-icon"]')).toHaveClass('size-12')
    })

    it('renders no chin when the item names no app', () => {
      const view = render(<NewsCard item={WITHOUT_LINK!} />)

      expect(view.container.querySelector('[data-slot="news-card-app"]')).toBeNull()
    })
  })
})

describe('a card without a picture, and the words on one (2026-09-07)', () => {
  it('shows the icon it is handed, centred on the tint, where the picture would be', () => {
    const view = render(<NewsCard item={WITHOUT_LINK!} icon={<span data-testid='icon'>icon</span>} />)
    const icon = view.container.querySelector('[data-slot="news-card-icon"]')

    expect(icon).not.toBeNull()
    expect(icon).toHaveClass('absolute', 'inset-0', 'flex', 'items-center', 'justify-center')
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })

  it('shows no icon over a picture', () => {
    const view = render(<NewsCard item={WITH_LINK!} icon={<span data-testid='icon'>icon</span>} />)

    expect(view.container.querySelector('[data-slot="news-card-icon"]')).toBeNull()
  })

  it('shades the foot deeply enough for a title on a light picture', () => {
    const view = render(<NewsCard item={WITH_LINK!} />)

    // A linear shade to .6 left a title at 4.24 and a caption at 1.0 on a white picture; three stops, to .8.
    expect(view.container.querySelector('[data-slot="news-card-shade"]')).toHaveClass(
      'from-20%',
      'via-black/50',
      'via-60%',
      'to-black/80'
    )
    expect(view.container.querySelector('[data-slot="news-card-shade"]')).not.toHaveClass('to-black/60', 'from-30%')
  })
})
