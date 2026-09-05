import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { STIX } from '@altshelf/constants/test-support/catalog'
import type { SourceDetail } from '@/data/types'
import { SourceHeader } from '@/modules/storefront/source-header'
import { render } from '../../helpers/render'

/** A source's title lockup and its fact ribbon (§20.8), built from the detail the repository returns. */
const SOURCE: SourceDetail = {
  ...STIX,
  featuredApps: [],
  feedUrl: 'https://example.test/source.json',
  lastIndexedAt: '2026-09-05T10:00:00.000Z'
}

describe('source-header', () => {
  it('names the source as the page heading at the large-title role, with its round mark at 40px before it', () => {
    const view = render(<SourceHeader source={SOURCE} listings={[]} newsCount={0} actions={null} />)

    expect(screen.getByRole('heading', { level: 1, name: STIX.name })).toHaveClass('text-large-title', 'font-bold')
    expect(view.container.querySelector('[data-slot="source-title-mark"]')).toHaveClass('size-10')
    expect(view.container.querySelector('[data-slot="source-icon"]')).not.toHaveClass('bg-tint-foreground/20')
    expect(view.container.querySelector('[data-slot="hero"]')).toBeNull()
  })

  it('writes when the feed was last read as a short day and month, with the year as the sub line', () => {
    // "5 September 2026" filled the phone's ribbon and was cut mid-word at the column's edge; the App Store's own
    // ribbon keeps every value to a word or two and puts the rest in the small line under it.
    const view = render(<SourceHeader source={SOURCE} listings={[]} newsCount={0} actions={null} />)
    const item = screen.getByText('Updated').closest('[data-slot="ribbon-item"]') as HTMLElement

    expect(item.querySelector('[data-slot="ribbon-value"]')).toHaveTextContent(/^5 Sept?$/)
    expect(item.querySelector('[data-slot="ribbon-sub"]')).toHaveTextContent('2026')
    expect(view.container.textContent).not.toContain('5 September 2026')
  })

  it('says nothing about a read that never happened', () => {
    const { lastIndexedAt: _never, ...unreached } = SOURCE
    render(<SourceHeader source={unreached} listings={[]} newsCount={0} actions={null} />)

    expect(screen.queryByText('Updated')).toBeNull()
  })
})
