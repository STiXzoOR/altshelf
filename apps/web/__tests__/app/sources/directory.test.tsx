import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import Directory from '@/app/[locale]/(hub)/sources/page'
import { EMPTY, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const params = { params: Promise.resolve({ locale: 'en-GB' }), searchParams: Promise.resolve({}) }

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('the sources directory', () => {
  it('lists a card per source, linking to its storefront', async () => {
    render(await Directory(params))

    // Awaited: the cards stream in under `Suspense` so the page can be a static shell.
    expect(await screen.findByRole('link', { name: /STiX Apps/ })).toHaveAttribute('href', '/sources/stix')
  })

  it('says what a reviewer decided and what the last run found', async () => {
    render(await Directory(params))
    const card = await screen.findByRole('link', { name: /STiX Apps/ })

    expect(within(card).getByText('Developer')).toBeInTheDocument()
    expect(within(card).getByText('Online')).toBeInTheDocument()
  })

  it('words the app count rather than printing a bare number', async () => {
    render(await Directory(params))

    expect(within(await screen.findByRole('link', { name: /STiX Apps/ })).getByText('42 apps')).toBeInTheDocument()
  })

  it('says that AltShelf lists what other people publish', async () => {
    render(await Directory(params))

    await screen.findByRole('link', { name: /STiX Apps/ })

    expect(screen.getAllByText(/lists what third-party sources publish/).length).toBeGreaterThan(0)
  })

  it('shows the empty state when nothing is indexed', async () => {
    stubHub(EMPTY)
    render(await Directory(params))

    expect(await screen.findByText('No sources yet')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await Directory(params))
    await screen.findByRole('link', { name: /STiX Apps/ })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
