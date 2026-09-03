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
})
