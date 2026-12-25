import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { WhatsNew } from '@/components/storefront/whats-new'
import { render } from '../../helpers/render'

/** What's New: the latest version and its date under the title, then its notes, folded. */
const NOTES = [
  'Nintendo DS support, with both screens.',
  'A control layout you can move where you like.',
  'Fixed keyboard support on iOS 26.',
  'Fixed the "outdated emulator" error with RetroAchievements.'
].join('\n')

const props = {
  title: "What's New",
  notes: NOTES,
  dateLabel: '8 April 2025',
  versionLabel: 'Version 1.7.1',
  moreLabel: 'More',
  history: <a href='/apps/delta/versions'>Version History</a>,
  emptyLabel: 'No release notes for this version.'
}

describe('whats-new', () => {
  it('is a section titled in the caller’s words, with the way to the rest of the history at its end', () => {
    render(<WhatsNew {...props} />)
    const title = screen.getByRole('heading', { level: 2, name: "What's New" })

    expect(within(title.parentElement!).getByRole('link', { name: 'Version History' })).toBeInTheDocument()
  })

  it('folds the notes after five lines', () => {
    const view = render(<WhatsNew {...props} />)

    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveClass('line-clamp-5', 'text-body')
    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveTextContent('Nintendo DS support')
  })

  it('says the version and its date on one quiet line over the notes', () => {
    const view = render(<WhatsNew {...props} />)
    const meta = view.container.querySelector('[data-slot="whats-new-meta"]')

    expect(meta).toHaveTextContent('Version 1.7.1 · 8 April 2025')
    expect(meta).toHaveClass('text-callout', 'text-muted-foreground', 'tabular-nums')
  })

  it('breaks a version that is longer than the screen', () => {
    const view = render(<WhatsNew {...props} versionLabel={`Version ${'0123456789abcdef'.repeat(5)}`} />)

    expect(view.container.querySelector('[data-slot="whats-new-meta"]')).toHaveClass('wrap-anywhere')
  })

  it('says the version alone where the feed gave no date', () => {
    const view = render(<WhatsNew {...props} dateLabel={undefined} />)

    expect(view.container.querySelector('[data-slot="whats-new-meta"]')?.textContent).toBe('Version 1.7.1')
  })

  it('says so, in the caller’s words, when the version has no notes', () => {
    render(<WhatsNew {...props} notes={undefined} />)

    expect(screen.getByText('No release notes for this version.')).toBeInTheDocument()
    expect(screen.queryByText('Nintendo DS support', { exact: false })).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<WhatsNew {...props} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
