import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import Home from '@/app/[locale]/(hub)/page'
import { EMPTY, resetHub, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const params = { params: Promise.resolve({ locale: 'en-GB' }), searchParams: Promise.resolve({}) }

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('the home page', () => {
  it('renders a shelf per shelf the hub returns, named for what is on it', async () => {
    render(await Home(params))

    // By name rather than by count: the sidebar's own controls are groups too, and a count would pass for the
    // wrong reason the moment one of them moved. Awaited because the shelves stream in under `Suspense` — the
    // page is a static shell and the catalogue arrives behind it.
    expect(await screen.findByRole('group', { name: 'New and updated' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Carried by the most sources' })).toBeInTheDocument()
  })

  it('links each app to its canonical page, not to a source', async () => {
    // The hub's whole point: one app is one page whoever carries it. A link into a source page here would make
    // the home shelf an advertisement for whichever source happened to be canonical.
    render(await Home(params))

    expect(await screen.findByRole('link', { name: /Delta/ })).toHaveAttribute('href', '/apps/com.rileytestut.Delta')
  })

  it('offers a chip per category, into the browse page', async () => {
    render(await Home(params))

    expect(await screen.findByRole('link', { name: /Games/ })).toHaveAttribute('href', '/apps?category=games')
  })

  it('shows the empty state when the catalogue is empty rather than an empty shelf', async () => {
    stubHub(EMPTY)
    render(await Home(params))

    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'New and updated' })).toBeNull()
  })

  it('puts the shelves inside the main landmark', async () => {
    render(await Home(params))

    await screen.findByRole('group', { name: 'New and updated' })

    expect(within(screen.getByRole('main')).getByRole('group', { name: 'New and updated' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await Home(params))
    await screen.findByRole('group', { name: 'New and updated' })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
