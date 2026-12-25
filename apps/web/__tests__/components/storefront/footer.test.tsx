import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Footer } from '@/components/storefront/footer'
import { render } from '../../helpers/render'

/**
 * `apps.apple.com`'s footer (spec §20.5): the locale row first, each entry parted by a hairline, then the line of
 * small print, then the links row, all at callout size in the secondary label on the footer ground. On a
 * desktop, where the sidebar is; an iPhone and an iPad have the settings sheet instead.
 */

const LOCALES = [
  { label: 'English (UK)', href: '/sources', locale: 'en-GB', current: true },
  { label: 'Ελληνικά', href: '/sources', locale: 'el', current: false }
]
const LINKS = [
  { label: 'About', href: '/about' },
  { label: 'GitHub', href: 'https://example.invalid', external: true }
]

describe('footer', () => {
  it('is a contentinfo landmark carrying the note it was given', () => {
    render(<Footer note='AltStore PAL installs notarized apps in the EU.' />)

    expect(screen.getByRole('contentinfo')).toHaveTextContent('AltStore PAL installs notarized apps in the EU.')
  })

  it("sits on the App Store's footer ground at callout size, on a desktop alone", () => {
    render(<Footer note='A note.' />)

    expect(screen.getByRole('contentinfo')).toHaveClass(
      'bg-footer',
      'text-callout',
      'text-muted-foreground',
      'hidden',
      'desktop:block',
      'px-(--gutter)'
    )
    expect(screen.getByRole('contentinfo')).not.toHaveClass('sm:block')
  })

  it('keeps what the reader searched for or filtered in the other language', () => {
    window.history.replaceState(null, '', '/sources?trust=developer&q=a+b')
    render(
      <Footer note='A note.' localesLabel='Language' locales={[{ label: 'Deutsch', href: '/sources', locale: 'de' }]} />
    )
    const link = screen.getByRole('link', { name: 'Deutsch' })
    // As the server sends it: the page is the same for every address.
    expect(link).toHaveAttribute('href', '/de/sources')

    fireEvent.pointerDown(link)
    expect(link).toHaveAttribute('href', '/de/sources?trust=developer&q=a+b')

    // The next page is reached without this one going away.
    window.history.replaceState(null, '', '/sources')
    fireEvent.focus(link)
    expect(link).toHaveAttribute('href', '/de/sources')
    window.history.replaceState(null, '', '/')
  })

  it('lists the locales first, marking the current one, each a link to the same page in that language', () => {
    render(<Footer note='A note.' localesLabel='Language' locales={LOCALES} />)
    const list = screen.getByRole('list', { name: 'Language' })
    const links = within(list).getAllByRole('link')

    expect(links.map((link) => link.textContent)).toEqual(['English (UK)', 'Ελληνικά'])
    expect(links[0]).toHaveAttribute('data-current', 'true')
    expect(links[0]).not.toHaveAttribute('aria-current')
    expect(links[1]).toHaveAttribute('href', '/el/sources')
    // Its own letters, in its own voice.
    expect(links[1]).toHaveAttribute('lang', 'el')
    expect(screen.getByRole('contentinfo').firstElementChild?.contains(list)).toBe(true)
  })

  it('parts the entries of a row with a hairline, as the App Store does', () => {
    render(<Footer note='A note.' localesLabel='Language' locales={LOCALES} />)
    const items = within(screen.getByRole('list', { name: 'Language' })).getAllByRole('listitem')

    expect(items[1]).toHaveClass('border-s', 'border-secondary')
  })

  it('renders the links row last, and opens an external one safely', () => {
    render(<Footer note='A note.' linksLabel='More' links={LINKS} />)
    const list = screen.getByRole('list', { name: 'More' })

    expect(within(list).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    const github = within(list).getByRole('link', { name: 'GitHub' })
    expect(github).toHaveAttribute('href', 'https://example.invalid')
    expect(github).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('contentinfo').lastElementChild?.contains(list)).toBe(true)
  })

  it('renders no list when it was given none', () => {
    render(<Footer note='A note.' />)

    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(
      <Footer note='A note.' localesLabel='Language' locales={LOCALES} linksLabel='More' links={LINKS} />
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
