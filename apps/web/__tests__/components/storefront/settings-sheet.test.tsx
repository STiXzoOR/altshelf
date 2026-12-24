import type * as React from 'react'
import { ThemeProvider } from 'next-themes'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { SettingsRow, SettingsSheet } from '@/components/storefront/settings-sheet'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** Everything a reader can set, in one sheet (spec §9): from the store picker on a phone and an iPad, from the sidebar on a desktop. */
const WORDS = {
  title: 'Settings',
  close: 'Close',
  appearance: 'Appearance',
  language: 'Language',
  store: 'Store',
  sensitive: 'Sensitive content',
  sensitiveBlur: 'Blur',
  sensitiveShow: 'Show',
  notices: 'Notices',
  noticesReset: 'Show dismissed notices again',
  about: 'About'
}

const APPEARANCE = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
] as const

const LOCALES = [
  { label: 'English (UK)', href: '/sources', locale: 'en-GB', current: true },
  { label: 'Deutsch', href: '/sources', locale: 'de', current: false }
]

const LINKS = [
  { label: 'About AltShelf', href: '/about' },
  { label: 'GitHub', href: 'https://example.invalid', external: true }
]

async function openSheet(beside?: React.ReactNode) {
  const user = userEvent.setup()
  render(
    <ThemeProvider attribute='class' storageKey='theme'>
      {beside}
      <SettingsSheet
        trigger={<SettingsRow label='Open settings' />}
        words={WORDS}
        appearance={APPEARANCE}
        locales={LOCALES}
        store={<button type='button'>every store</button>}
        links={LINKS}
      />
    </ThemeProvider>,
    { pathname: '/sources' }
  )
  await user.click(screen.getByRole('button', { name: 'Open settings' }))
  return { user, sheet: await screen.findByRole('dialog', { name: 'Settings' }) }
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.dataset.nsfw = 'blur'
  stubMatchMediaAtWidth(1280)
})
afterEach(() => {
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.nsfw
  document.documentElement.classList.remove('dark', 'light')
})

describe('settings-sheet', () => {
  it("lists spec §9's rows in order: appearance, language, store, sensitive content, notices, about", async () => {
    const opened = await openSheet()

    expect(
      within(opened.sheet)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(['Appearance', 'Language', 'Store', 'Sensitive content', 'Notices', 'About'])
  })

  it('has no glass on its glass: every segmented control in it has a solid track', async () => {
    const opened = await openSheet()
    const tracks = opened.sheet.querySelectorAll('[data-slot="segmented"]')

    expect(tracks).toHaveLength(2)
    for (const track of tracks) {
      expect(track).toHaveClass('bg-secondary')
      expect(track).not.toHaveClass('material-glass')
    }
  })

  it('switches the theme through next-themes', async () => {
    const opened = await openSheet()
    const appearance = within(opened.sheet).getByRole('group', { name: 'Appearance' })
    expect(within(appearance).getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true')

    await opened.user.click(within(appearance).getByRole('button', { name: 'Dark' }))

    expect(localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')
    expect(within(appearance).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('sets sensitive content to Blur or Show, and html[data-nsfw] follows', async () => {
    const opened = await openSheet()
    const sensitive = within(within(opened.sheet).getByRole('group', { name: 'Sensitive content' }))
    expect(sensitive.getByRole('button', { name: 'Blur' })).toHaveAttribute('aria-pressed', 'true')

    await opened.user.click(sensitive.getByRole('button', { name: 'Show' }))
    expect(document.documentElement).toHaveAttribute('data-nsfw', 'show')
    // As the boot script reads it back on the next page.
    expect(localStorage.getItem('nsfw')).toBe('"show"')

    await opened.user.click(sensitive.getByRole('button', { name: 'Blur' }))
    expect(document.documentElement).toHaveAttribute('data-nsfw', 'blur')
  })

  it('Reset clears the dismissed notices, and the page behind shows them again', async () => {
    localStorage.setItem('notices', '["unverified"]')
    document.documentElement.dataset['dismissed'] = 'unverified'
    const opened = await openSheet(
      <NoticeGate notices={['unverified']} dismissLabel='Got it'>
        Nobody has reviewed this.
      </NoticeGate>
    )
    expect(screen.queryByText('Nobody has reviewed this.')).toBeNull()

    await opened.user.click(within(opened.sheet).getByRole('button', { name: 'Show dismissed notices again' }))

    expect(localStorage.getItem('notices')).toBeNull()
    expect(document.documentElement.dataset['dismissed']).toBeUndefined()
    expect(screen.getByText('Nobody has reviewed this.')).toBeInTheDocument()
  })

  it('keeps the query of the page in the other language', async () => {
    window.history.replaceState(null, '', '/sources?q=delta')
    const opened = await openSheet()
    const german = within(opened.sheet).getByRole('link', { name: 'Deutsch' })

    await opened.user.hover(german)

    expect(german).toHaveAttribute('href', '/de/sources?q=delta')
    window.history.replaceState(null, '', '/')
  })

  it('shows every locale as the same page in that language', async () => {
    const opened = await openSheet()
    const languages = within(within(opened.sheet).getByRole('list', { name: 'Language' }))

    expect(languages.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      // Prefixed even for the default: that is what tells the proxy the reader chose it, and it answers without the prefix.
      ['English (UK)', '/en-GB/sources'],
      ['Deutsch', '/de/sources']
    ])
    expect(languages.getByRole('link', { name: 'English (UK)' })).toHaveAttribute('aria-current', 'true')
    expect(languages.getByRole('link', { name: 'Deutsch' })).not.toHaveAttribute('aria-current')
    expect(languages.getByRole('link', { name: 'Deutsch' })).toHaveAttribute('lang', 'de')
  })

  it('leads to the site’s own pages, and closes behind the reader', async () => {
    const opened = await openSheet()

    expect(within(opened.sheet).getByRole('link', { name: 'GitHub' })).toHaveAttribute('rel', 'noopener noreferrer')
    await opened.user.click(within(opened.sheet).getByRole('link', { name: 'About AltShelf' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('has a Close', async () => {
    const opened = await openSheet()

    await opened.user.click(within(opened.sheet).getByRole('button', { name: 'Close' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('gives every row that is pressed 44px', async () => {
    const opened = await openSheet()

    for (const link of within(opened.sheet).getAllByRole('link')) {
      expect(link).toHaveClass('min-h-11')
    }
    expect(within(opened.sheet).getByRole('button', { name: 'Show dismissed notices again' })).toHaveClass('min-h-11')
  })

  for (const shell of [
    { name: 'a drawer on a phone', width: 390, slot: 'drawer-popup' },
    { name: 'a dialog elsewhere', width: 1280, slot: 'dialog-content' }
  ]) {
    it(`is ${shell.name}`, async () => {
      stubMatchMediaAtWidth(shell.width)
      const opened = await openSheet()

      expect(opened.sheet).toHaveAttribute('data-slot', shell.slot)
    })

    it(`has no axe violations as ${shell.name}`, async () => {
      stubMatchMediaAtWidth(shell.width)
      await openSheet()
      const results = await axe(document.body)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
    })
  }
})

describe('the settings row', () => {
  it('is a 44px row on the card of the sheet it is in, and never glass on glass', () => {
    render(<SettingsRow label='Open settings' />)
    const button = screen.getByRole('button', { name: 'Open settings' })

    expect(button).toHaveClass('min-h-11', 'bg-card', 'rounded-3xl', 'focus-visible:ring-2', 'focus-visible:ring-ring')
    expect(button.className).not.toMatch(/material-/)
    expect(button).toHaveAttribute('type', 'button')
  })
})
