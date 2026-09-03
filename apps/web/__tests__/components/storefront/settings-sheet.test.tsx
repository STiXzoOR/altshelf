import { ThemeProvider } from 'next-themes'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsSheet } from '@/components/storefront/settings-sheet'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** What a phone gets instead of a footer and a sidebar. */

const APPEARANCE = {
  label: 'Appearance',
  options: [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' }
  ]
} as const

beforeEach(() => {
  localStorage.clear()
  stubMatchMediaAtWidth(390)
})
afterEach(() => vi.unstubAllGlobals())

function renderSheet(props: Record<string, unknown> = {}) {
  return render(
    <ThemeProvider attribute='class' storageKey='theme'>
      <SettingsSheet
        open
        onOpenChange={vi.fn()}
        title='Settings'
        appearance={APPEARANCE}
        note='AltStore PAL installs notarized apps in the EU.'
        {...props}
      />
    </ThemeProvider>
  )
}

describe('settings-sheet', () => {
  it('labels its sections, so a reader can move between them', async () => {
    renderSheet()

    expect(await screen.findByRole('group', { name: 'Appearance' })).toBeInTheDocument()
  })

  it('renders no About section at all when a source published no links', () => {
    // An empty section with a heading is a promise of content that is not there.
    const view = renderSheet()

    expect(view.container.ownerDocument.querySelector('[data-slot="settings-sheet-about"]')).toBeNull()
  })

  it('renders one when there are links, and opens them safely', () => {
    renderSheet({ aboutHeading: 'About', links: [{ href: 'https://example.invalid', label: 'Website' }] })

    const link = screen.getByRole('link', { name: 'Website' })

    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('takes the store note as a prop rather than owning the sentence', () => {
    renderSheet()

    expect(screen.getByText('AltStore PAL installs notarized apps in the EU.')).toBeInTheDocument()
  })
})
