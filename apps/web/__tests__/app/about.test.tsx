import { screen, within } from '@testing-library/react'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import About from '@/app/[locale]/[store]/(hub)/about/page'
import { DIRECTORY_PAGE_SIZE } from '@/data/hub-types'
import { searchQuerySchema } from '@/lib/api/search-schema'
import german from '@/messages/de.json'
import english from '@/messages/en-GB.json'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

const params = { params: Promise.resolve({ locale: 'en-GB', store: 'all' }), searchParams: Promise.resolve({}) }

/**
 * The address `SECURITY.md` names, read from the file rather than repeated here.
 *
 * §9 says `/about` carries the contact address from `SECURITY.md`. Two copies of an address is one that goes stale
 * the day the other changes, and the stale one is always the one nobody reads.
 */
function contactFromSecurityMd(): string {
  const security = readFileSync(join(import.meta.dirname, '../../../../SECURITY.md'), 'utf8')
  const found = /\*\*([\w.-]+@[\w.-]+)\*\*/.exec(security)
  if (found?.[1] === undefined) {
    throw new Error('SECURITY.md names no contact address')
  }
  return found[1]
}

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe('/about', () => {
  it('has the round way back above its title on a phone and an iPad, and none on a desktop', async () => {
    render(await About(params), { device: 'phone' })
    const back = screen.getByRole('link', { name: 'Back' })

    expect(back.closest('[data-slot="page-title"]')).not.toBeNull()
    expect(back).toHaveAttribute('href', '/')
    expect(back).toHaveClass('size-11', 'desktop:hidden')
  })

  it('explains all four trust levels, and the labels that warn in the words every page has for them', async () => {
    render(await About(params))

    for (const term of [
      'Official',
      'Developer',
      'Community',
      'Unverified',
      'Mature',
      'Tweaked build',
      'Needs a jailbreak'
    ]) {
      expect(screen.getByRole('heading', { name: term })).toBeInTheDocument()
    }
  })

  it('states that AltShelf hosts nothing', async () => {
    render(await About(params))

    expect(screen.getByText(/does not host/i)).toBeInTheDocument()
  })

  it('states that AltShelf is not affiliated with AltStore', async () => {
    // Deferred here by milestone 4 when the key colour became AltStore's teal.
    render(await About(params))

    expect(screen.getByText(/not affiliated/i)).toBeInTheDocument()
  })

  it('explains how a takedown works', async () => {
    render(await About(params))

    expect(screen.getByRole('heading', { name: 'Removing a source' })).toBeInTheDocument()
  })

  it('names the contact address SECURITY.md names', async () => {
    render(await About(params))

    expect(screen.getByRole('link', { name: contactFromSecurityMd() })).toHaveAttribute(
      'href',
      `mailto:${contactFromSecurityMd()}`
    )
  })

  it('has an anchor the API documentation links to', async () => {
    render(await About(params))

    expect(document.getElementById('api')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(await About(params))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('/about#api', () => {
  it('says how many sources the list answers with, and how to find another', async () => {
    render(await About(params))
    const list = screen.getByText('/api/v1/sources').parentElement

    expect(list).toHaveTextContent(`first ${String(DIRECTORY_PAGE_SIZE)} sources`)
    expect(list).toHaveTextContent('/api/v1/search')
    expect(list?.textContent).not.toMatch(/every source/i)
  })

  it('says so in every language', () => {
    const folder = join(import.meta.dirname, '../../messages')
    const silent = readdirSync(folder).filter((file) => {
      const messages = JSON.parse(readFileSync(join(folder, file), 'utf8')) as typeof english
      return !/\{count\}.*\/api\/v1\/search/.test(messages.about.apiSources)
    })

    expect(silent).toEqual([])
  })

  it('documents every endpoint §7.8 publishes', async () => {
    render(await About(params))

    for (const path of ['/api/v1/sources', '/api/v1/sources/{slug}', '/api/v1/apps/{bundleId}', '/api/v1/search']) {
      expect(screen.getByText(path)).toBeInTheDocument()
    }
  })

  it('lists the fields from the schemas themselves, so it cannot describe one the API does not return', async () => {
    // `feedUrl` is on the source detail schema and nowhere else. If the endpoint stopped returning it, this line
    // would stop mentioning it in the same commit.
    render(await About(params))

    expect(screen.getByText(/appCount, apps, description, feedUrl/)).toBeInTheDocument()
  })
})

describe('/about on the guide’s layout', () => {
  it('is set in the guide’s sections, each a region named by its heading', async () => {
    const view = render(await About(params))
    const sections = [...view.container.querySelectorAll('[data-slot="guide-section"]')]

    expect(sections.map((section) => section.querySelector('h2')?.textContent)).toEqual([
      'What AltShelf is',
      'Trust',
      'Content labels',
      'Adding a source',
      'Removing a source',
      'Contact',
      'The API'
    ])
    for (const section of sections) {
      expect(screen.getByRole('region', { name: section.querySelector('h2')!.textContent })).toBe(section)
    }
    expect(screen.getByRole('main').querySelectorAll('section')).toHaveLength(sections.length)
  })

  it('opens with the mark, and leads to the guide and to the sources’ health', async () => {
    render(await About(params), { device: 'phone' })
    const main = screen.getByRole('main')

    expect(main.querySelector('[data-slot="logo-mark"]')).not.toBeNull()
    expect(within(main).getByRole('link', { name: 'How installing works' })).toHaveAttribute('href', '/guide')
    expect(within(main).getByRole('link', { name: 'Source health' })).toHaveAttribute('href', '/status')
  })
})

describe('/about under the App Store layout', () => {
  it('documents what the search answers with around its results', async () => {
    render(await About(params))
    const search = screen.getByText('/api/v1/search').parentElement

    for (const field of ['loose', 'sources', 'sourcesTotal', 'total', 'nextOffset']) {
      expect(search?.textContent).toMatch(new RegExp(`\\b${field}\\b`))
    }
  })

  it('says in both languages when the sources are answered, and that the limit is theirs too', () => {
    for (const messages of [english, german]) {
      expect(messages.about.apiSearch).toMatch(/\bsources\b.*\bstore\b.*\blimit\b.*\bsourcesTotal\b.*\b0\b/)
    }
  })

  it('names every parameter of the search in German too', () => {
    const parameters = Object.keys(searchQuerySchema.shape)

    for (const messages of [english, german]) {
      expect(parameters.filter((name) => !new RegExp(`\\b${name}\\b`).test(messages.about.apiSearch))).toEqual([])
    }
  })

  it('opens with the page title and the lede', async () => {
    const view = render(await About(params))
    const title = view.container.querySelector<HTMLElement>('[data-slot="page-title"]')

    expect(title).not.toBeNull()
    expect(within(title as HTMLElement).getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(title?.querySelector('[data-slot="page-title-lede"]')?.textContent).toBeTruthy()
  })

  it('marks no section current, because it is not inside one', async () => {
    // It said Home was current, and a reader on About who saw Home lit had been told they were somewhere else.
    // apps.apple.com lights nothing on a page outside its sections.
    const view = render(await About(params))

    expect(view.container.querySelector('[aria-current="page"]')).toBeNull()
  })
})
