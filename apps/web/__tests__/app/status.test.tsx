import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import Status from '@/app/[locale]/[store]/(hub)/status/page'
import type { HealthReport } from '@/data/hub-types'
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

const REPORT: HealthReport = {
  checkedAt: '2026-12-23T20:45:13.000Z',
  total: 1285,
  working: 1174,
  failing: [
    { source: STIX, since: '2026-12-20T20:45:13.000Z', reason: 'gone' },
    { source: FRINGE, since: null, reason: 'server' }
  ]
}

const report = (overrides: Partial<HealthReport> = {}) =>
  stubHub({ health: () => Promise.resolve({ ...REPORT, ...overrides }) })

const figure = (label: string) =>
  within(screen.getByRole('main')).getByText(label, { selector: 'dt' }).closest('[data-slot="health-figure"]')

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  report()
})
afterEach(() => resetHub())

describe('/status', () => {
  it('has the round way back above its title on a phone and an iPad, and none on a desktop', async () => {
    render(await Status(params), { device: 'phone' })
    const back = screen.getByRole('link', { name: 'Back' })

    expect(back.closest('[data-slot="page-title"]')).not.toBeNull()
    expect(back).toHaveAttribute('href', '/sources')
    expect(back).toHaveClass('size-11', 'desktop:hidden')
  })

  it('says when the sources were read as a moment that stays true, and as one a script can read', async () => {
    render(await Status(params))
    const time = screen.getByText('Checked 23 December 2026 at 20:45 UTC')

    expect(time.tagName).toBe('TIME')
    expect(time).toHaveAttribute('datetime', '2026-12-23T20:45:13.000Z')
    expect(screen.getByRole('main').textContent).not.toMatch(/\bago\b|today|yesterday/i)
  })

  it('has three figures: every source, the working ones and the ones that couldn’t be read', async () => {
    render(await Status(params))

    expect(figure('Sources')).toHaveTextContent('1,285')
    expect(figure('Working')).toHaveTextContent('1,174')
    expect(figure('Couldn’t be read')).toHaveTextContent('2')
    expect(figure('Couldn’t be read')).toHaveTextContent('at the last check')
  })

  it('lists each source with what happened and when it was last read, and leads to its page', async () => {
    render(await Status(params))
    const table = within(screen.getByRole('table', { name: 'Couldn’t be read' }))
    const rows = table.getAllByRole('row')

    expect(
      within(rows[0]!)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent)
    ).toEqual(['Source', 'What happened', 'Last read'])
    expect(rows).toHaveLength(3)
    expect(within(rows[1]!).getByRole('link', { name: STIX.name })).toHaveAttribute('href', `/sources/${STIX.slug}`)
    expect(within(rows[1]!).getByRole('rowheader')).toHaveTextContent(STIX.name)
    expect(within(rows[1]!).getAllByRole('cell')[0]).toHaveTextContent('The source’s address couldn’t be found.')
    expect(within(rows[1]!).getAllByRole('cell')[1]).toHaveTextContent('20 December 2026')
    expect(within(rows[2]!).getAllByRole('cell')[0]).toHaveTextContent('The source’s server answered with an error.')
    expect(within(rows[2]!).getAllByRole('cell')[1]).toHaveTextContent('Not read yet')
  })

  it('is a real table wherever it has columns, so it is read aloud as one', async () => {
    render(await Status(params))
    const table = screen.getByRole('table', { name: 'Couldn’t be read' })

    for (const part of [table, ...table.querySelectorAll('tr, tbody, th, td')]) {
      expect(part.className.split(/\s+/).filter((name) => /^(?:block|grid|flex)$/.test(name))).toEqual([])
    }
  })

  it('says what each of its parts is, for a browser that forgets once a phone lays them out as lines', async () => {
    render(await Status(params), { device: 'phone' })
    const table = screen.getByRole('table', { name: 'Couldn’t be read' })
    const roles = (selector: string) => [
      ...new Set([...table.querySelectorAll(selector)].map((part) => part.getAttribute('role')))
    ]

    expect(table).toHaveAttribute('role', 'table')
    expect(roles('thead, tbody')).toEqual(['rowgroup'])
    expect(roles('tr')).toEqual(['row'])
    expect(roles('thead th')).toEqual(['columnheader'])
    expect(roles('tbody th')).toEqual(['rowheader'])
    expect(roles('td')).toEqual(['cell'])
  })

  it('names the date on a phone, where no head stands over it', async () => {
    render(await Status(params), { device: 'phone' })

    expect(screen.getByText('Last read 20 December 2026')).toHaveClass('md:hidden')
    expect(screen.getByText('20 December 2026', { selector: 'time *' })).toHaveClass('max-md:hidden')
  })

  it.each([
    ['every source was asked', 1285, 'Every source could be read'],
    ['one was never asked', 1284, 'No source failed at the last check']
  ] as const)('has no table and no heading over one when nothing failed and %s', async (_, working, title) => {
    report({ failing: [], working })
    render(await Status(params))
    const main = within(screen.getByRole('main'))

    expect(main.getAllByRole('heading').map((heading) => [heading.tagName, heading.textContent])).toEqual([
      ['H1', 'Source health'],
      ['H2', title]
    ])
    expect(main.queryByRole('table')).toBeNull()
  })

  it('words a check that nothing failed as a heading in both languages, with no full stop', () => {
    expect([english.status.allWorking, english.status.noneFailed]).toEqual([
      'Every source could be read',
      'No source failed at the last check'
    ])
    expect([german.status.allWorking, german.status.noneFailed]).toEqual([
      'Alle Quellen konnten gelesen werden',
      'Bei der letzten Prüfung ist keine Quelle ausgefallen'
    ])
  })

  it('claims nothing before anything has been checked', async () => {
    report({ checkedAt: null, total: 0, working: 0, failing: [] })
    render(await Status(params))

    expect(screen.getByText('No source has been checked yet.')).toBeInTheDocument()
    expect(screen.queryByText('Every source could be read')).toBeNull()
    expect(screen.queryByText(/^Checked/)).toBeNull()
  })

  it('is written in both languages, a sentence for each reason', () => {
    expect(Object.keys(german.status).toSorted()).toEqual(Object.keys(english.status).toSorted())
    for (const words of [english.status, german.status]) {
      for (const sentence of [
        words.reasonSlow,
        words.reasonGone,
        words.reasonRefused,
        words.reasonServer,
        words.reasonUnreadable,
        words.reasonUnknown
      ]) {
        expect(sentence).toMatch(/^[A-Z].*[^.]\.$/)
        expect(sentence).not.toMatch(/\d|https?|DNS|JSON|HTML/)
      }
    }
  })

  it.each(['phone', 'tablet', 'desktop'] as const)('has no axe violations on a %s', async (device) => {
    const view = render(await Status(params), { device })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
