import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { homeOf, STORE_IDS } from '@altshelf/constants/stores'
import Guide from '@/app/[locale]/[store]/(hub)/guide/page'
import german from '@/messages/de.json' with { type: 'json' }
import english from '@/messages/en-GB.json' with { type: 'json' }
import { resetHub, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const params = { params: Promise.resolve({ locale: 'en-GB', store: 'all' }), searchParams: Promise.resolve({}) }

const inOrder = (elements: readonly Element[]): boolean =>
  elements.every(
    (element, index) =>
      index === 0 || (elements[index - 1]!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  )

beforeEach(() => {
  document.cookie = 'altshelf-store=; path=/; max-age=0'
  stubMatchMediaAtWidth(390)
})
afterEach(() => resetHub())

describe('/guide', () => {
  it('has the round way back above its title on a phone and an iPad, and none on a desktop', async () => {
    render(await Guide(params), { device: 'phone' })
    const back = screen.getByRole('link', { name: 'Back' })

    expect(back.closest('[data-slot="page-title"]')).not.toBeNull()
    expect(back).toHaveAttribute('href', '/')
    expect(back).toHaveClass('size-11', 'desktop:hidden')
  })

  it('is, in order: the mark, three steps, what a source is, who runs one, and the choice of a store', async () => {
    render(await Guide(params), { device: 'phone' })
    const main = within(screen.getByRole('main'))
    const mark = screen.getByRole('main').querySelector('[data-slot="logo-mark"]')
    const heading = (name: string) => main.getByRole('heading', { name })

    expect(main.getByRole('heading', { level: 1, name: 'How installing works' })).toBeInTheDocument()
    expect(mark).not.toBeNull()
    expect(
      inOrder([
        mark!,
        heading('Pick the app that installs'),
        heading('Add the source'),
        heading('Get the app'),
        heading('What’s a source?'),
        heading('Who runs a source'),
        heading('Choose your store')
      ])
    ).toBe(true)
    expect(within(main.getByRole('list', { name: 'Three steps' })).getAllByRole('heading', { level: 3 })).toHaveLength(
      3
    )
  })

  it('names the five stores, each with its one line', async () => {
    render(await Guide(params), { device: 'phone' })
    const stores = within(screen.getByRole('list', { name: 'Pick the app that installs' })).getAllByRole('listitem')

    expect(stores.map((store) => store.querySelector('[data-slot="item-title"]')?.textContent)).toEqual([
      'AltStore PAL',
      'AltStore Classic',
      'SideStore',
      'Feather',
      'LiveContainer'
    ])
    for (const [index, line] of [
      'For the EU, Japan and Brazil, without a computer.',
      'You usually need a computer to set it up.',
      'You need a computer to set it up, and not after that.',
      'Installs with your own certificate',
      'Install it with AltStore Classic, SideStore or a computer.'
    ].entries()) {
      expect(stores[index]).toHaveTextContent(line)
    }
  })

  it('leads from each store to the page it is had from', async () => {
    render(await Guide(params), { device: 'phone' })
    const stores = within(screen.getByRole('list', { name: 'Pick the app that installs' })).getAllByRole('link')

    expect(stores.map((store) => store.getAttribute('href'))).toEqual(STORE_IDS.map(homeOf))
    for (const store of stores) {
      expect(store).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('speaks for AltShelf alone when it says who can’t install, and sends the reader to the store’s own page', async () => {
    render(await Guide(params), { device: 'phone' })

    expect(screen.getByText(/^AltShelf can’t put an app on your iPhone itself\./)).toHaveTextContent(
      'Get the one you want first, from its own page.'
    )
  })

  it('tells a Classic reader to update, because an older one does not answer Get', async () => {
    render(await Guide(params), { device: 'phone' })
    const row = screen.getByText('AltStore Classic', { selector: '[data-slot="item-title"]' }).closest('li')

    expect(row).toHaveTextContent('Update to AltStore Classic 2.2 or later')
  })

  it('says what each of the four trust levels means', async () => {
    render(await Guide(params), { device: 'phone' })
    const section = within(screen.getByRole('region', { name: 'Who runs a source' }))

    for (const [level, meaning] of [
      ['Official', 'AltStore or SideStore runs it.'],
      ['Developer', 'The developer of the apps in it runs it.'],
      ['Community', 'Someone in the community runs it, with apps by other people.'],
      ['Unverified', 'Nobody has checked who runs it yet. That is all it means.']
    ] as const) {
      expect(section.getByRole('heading', { name: level }).closest('[data-slot="guide-term"]')).toHaveTextContent(
        `${level}${meaning}`
      )
    }
  })

  it('opens the store picker, which is the stores alone here', async () => {
    const user = userEvent.setup()
    render(await Guide(params), { device: 'phone' })
    const section = within(screen.getByRole('region', { name: 'Choose your store' }))

    await user.click(section.getByRole('button', { name: 'Store: Every store' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Get opens' }))

    expect(sheet.getAllByRole('radio')).toHaveLength(6)
    expect(sheet.queryByRole('link', { name: 'How installing works' })).toBeNull()
  })

  it('names the store of the page before the browser has read the choice', async () => {
    document.cookie = 'altshelf-store=pal; path=/'
    render(await Guide({ ...params, params: Promise.resolve({ locale: 'en-GB', store: 'pal' }) }), { device: 'phone' })

    await waitFor(() => expect(screen.getByRole('button', { name: 'Store: PAL' })).toBeInTheDocument())
  })

  it('has a way on for a reader whose app is not here: the sources that cannot be read, and the form', async () => {
    render(await Guide(params), { device: 'phone' })
    const section = within(screen.getByRole('region', { name: 'Can’t find an app?' }))

    expect(section.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Source health', '/status'],
      ['Submit a source', '/sources?submit=true']
    ])
  })

  it('reads no catalogue', async () => {
    const asked = vi.fn(() => Promise.reject(new Error('the guide asked for the catalogue')))
    stubHub({
      stats: asked,
      categories: asked,
      directory: asked,
      topSources: asked,
      lastIndexedAt: asked,
      health: asked
    })
    render(await Guide(params))

    expect(asked).not.toHaveBeenCalled()
  })

  it('is written in both languages', () => {
    for (const namespace of ['guide', 'about'] as const) {
      expect(Object.keys(german[namespace]).toSorted()).toEqual(Object.keys(english[namespace]).toSorted())
    }
  })

  it.each(['phone', 'tablet', 'desktop'] as const)('has no axe violations on a %s', async (device) => {
    const view = render(await Guide(params), { device })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
