import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import News from '@/app/[locale]/(hub)/news/page'
import { EMPTY, NEWS, resetHub, stubHub } from '../helpers/hub.ts'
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

describe('the hub news page', () => {
  it('lists what sources published, newest first', async () => {
    stubHub({
      news: async () => [
        { ...NEWS[0]!, id: 'older', title: 'Older', date: '2026-01-01T00:00:00.000Z' },
        { ...NEWS[0]!, id: 'newest', title: 'Newest', date: '2026-09-02T00:00:00.000Z' }
      ]
    })
    render(await News(params))
    // Awaited: the items stream in under `Suspense` so the page can be a static shell.
    await screen.findByText('Older')

    // The order is the seam's, and the page must not resort it: the query orders by date with nulls last, and a
    // second sort here would be a second answer to the same question.
    const titles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(titles).toEqual(['Older', 'Newest'])
  })

  it('names the source that published each item, and links to it', async () => {
    render(await News(params))

    expect(await screen.findByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/sources/stix')
  })

  it('writes the date the British way, through the formatter', async () => {
    render(await News(params))

    expect(await screen.findByText('2 September 2026')).toBeInTheDocument()
  })

  it('renders the publisher’s own words untranslated', async () => {
    // §18.4: a feed's text is the publisher's and passes through. Translating it would be inventing words they
    // did not write.
    render(await News(params))

    expect(await screen.findByText('Delta 1.7 adds Nintendo DS')).toBeInTheDocument()
    expect(screen.getByText('Two screens, one app.')).toBeInTheDocument()
  })

  it('shows the empty state when no source has posted anything', async () => {
    stubHub(EMPTY)
    render(await News(params))

    expect(await screen.findByText('No news yet')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await News(params))
    await screen.findByText('Delta 1.7 adds Nintendo DS')
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
