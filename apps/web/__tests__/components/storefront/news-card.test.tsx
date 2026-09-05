import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { NEWS } from '@altshelf/constants/test-support/catalog'
import { NewsCard } from '@/components/storefront/news-card'
import { render } from '../../helpers/render'

/** One item from a source's news feed. */

const [WITH_LINK, WITHOUT_LINK] = NEWS

describe('news-card', () => {
  it('is one link over the whole card when the item goes somewhere', () => {
    render(<NewsCard item={WITH_LINK!} />)

    const link = screen.getByRole('link')

    expect(link).toHaveAttribute('href', WITH_LINK!.url)
    expect(link).toHaveAttribute('data-slot', 'news-card')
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

  /** Milestone 4b (§19.6, ADR 0040): the publisher's colour, the art above the words, the app beneath the card. */
  describe('as the story card', () => {
    it('paints the item’s tint as the ground through the tint pair', () => {
      const view = render(<NewsCard item={WITH_LINK!} />)
      const body = view.container.querySelector('[data-slot="news-card-body"]') as HTMLElement

      expect(body).toHaveClass('bg-tint', 'text-tint-foreground')
      expect(body.style.getPropertyValue('--tint')).toBe('oklch(0.55 0.18 290)')
    })

    it('sets no colour when the publisher gave none, so the key colour is the ground', () => {
      const view = render(<NewsCard item={WITHOUT_LINK!} />)
      const body = view.container.querySelector('[data-slot="news-card-body"]') as HTMLElement

      expect(body.style.getPropertyValue('--tint')).toBe('')
    })

    it('is the same height with or without artwork, so a shelf of them reads as one row of cards', () => {
      // Apple's story cards are one shape whatever is in them. The card is 4:5; artwork fills its top at 3:2 and
      // the words sit at the foot, on the tint alone where the publisher sent no picture.
      const { imageUrl: _image, ...bare } = WITH_LINK!
      const withArt = render(<NewsCard item={WITH_LINK!} />)
      const withoutArt = render(<NewsCard item={bare} />)

      expect(withArt.container.querySelector('[data-slot="news-card-body"]')).toHaveClass('aspect-4/5')
      expect(withoutArt.container.querySelector('[data-slot="news-card-body"]')).toHaveClass('aspect-4/5')
      expect(withoutArt.container.querySelector('[data-slot="news-card-image"]')).toBeNull()
    })

    it('puts the artwork at three by two above the words, and the date as the eyebrow', () => {
      const view = render(<NewsCard item={WITH_LINK!} />)

      expect(view.container.querySelector('[data-slot="news-card-image"]')).toHaveClass('aspect-3/2')
      expect(view.container.querySelector('[data-slot="news-card-date"]')).toHaveClass('uppercase')
    })

    it('rounds its corner as the Today card does, so a shelf of each reads as one family', () => {
      const view = render(<NewsCard item={WITH_LINK!} />)

      expect(view.container.querySelector('[data-slot="news-card-body"]')).toHaveClass('rounded-2xl')
      expect(view.container.querySelector('[data-slot="news-card-image"]')).toHaveClass('rounded-t-2xl')
      expect(view.container.querySelector('[data-slot="news-card"]')).toHaveClass('rounded-2xl')
    })

    it('renders the app the item is about beneath the card, outside the link', () => {
      const view = render(<NewsCard item={WITH_LINK!} app={<div data-testid='the-row'>Delta</div>} />)
      const row = screen.getByTestId('the-row')

      expect(view.container.querySelector('[data-slot="news-card-app"]')).toContainElement(row)
      expect(row.closest('a')).toBeNull()
    })

    it('renders no app slot when the item names none', () => {
      const view = render(<NewsCard item={WITHOUT_LINK!} />)

      expect(view.container.querySelector('[data-slot="news-card-app"]')).toBeNull()
    })
  })
})
