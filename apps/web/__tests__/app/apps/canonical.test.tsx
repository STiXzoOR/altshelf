import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import AppPage from '@/app/[locale]/(hub)/apps/[bundleId]/page'
import { CANONICAL, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const BUNDLE_ID = 'com.rileytestut.Delta'

const paramsFor = (bundleId: string) => ({
  params: Promise.resolve({ locale: 'en-GB', bundleId: encodeURIComponent(bundleId) }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('the canonical app page', () => {
  it('shows the canonical listing’s words, not the first carrier’s', async () => {
    render(await AppPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
    expect(screen.getByText(/all-in-one emulator/)).toBeInTheDocument()
  })

  it('lists every carrier under available-from', async () => {
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        carriers: [
          ...CANONICAL.carriers,
          {
            source: { ...CANONICAL.carriers[0]!.source, slug: 'other', name: 'Other Apps' },
            version: '1.6',
            canonical: false,
            installHref: `/sources/other/apps/${BUNDLE_ID}`,
            feedUrl: 'https://other.example/apps.json'
          }
        ]
      })
    })
    render(await AppPage(paramsFor(BUNDLE_ID)))
    const region = screen.getByRole('region', { name: 'Also available from' })

    // One row per carrier. Each row carries the source's name as a link and its own Get, so links are not rows.
    expect(region.querySelectorAll('[data-slot="available-from-row"]')).toHaveLength(2)
    expect(within(region).getByRole('link', { name: 'Other Apps' })).toHaveAttribute(
      'href',
      `/sources/other/apps/${BUNDLE_ID}`
    )
  })

  it('renders publisher text with its own lang when the feed declared one', async () => {
    // §18.4: a screen reader switches voice rather than reading German with an English one.
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        description: 'An all-in-one emulator.',
        localized: { de: { description: 'Eine Beschreibung des Emulators.' } }
      })
    })
    render(await AppPage({ ...paramsFor(BUNDLE_ID), params: Promise.resolve({ locale: 'de', bundleId: BUNDLE_ID }) }))

    expect(screen.getByText(/Beschreibung/)).toHaveAttribute('lang', 'de')
  })

  it('shows no bundle identifier anywhere on screen', async () => {
    // Constraint 11. It is a URL segment and an API field; it is never text.
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))

    expect(view.container.textContent).not.toContain(BUNDLE_ID)
  })

  it('404s on an unknown bundle id', async () => {
    await expect(AppPage(paramsFor('com.example.nothing'))).rejects.toThrow()
  })

  it('has no axe violations', async () => {
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
