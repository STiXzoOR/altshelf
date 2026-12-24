import { createFormatter } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { storyHref, toNewsView } from '@/modules/hub/news-view'
import { formats, locale, timeZone } from '../../helpers/intl.ts'

/**
 * A stored item as a card shows it. The date becomes words here, and an item the feed dates after now is pinned
 * (CONTEXT.md, 2026-09-07): its eyebrow is the word for that, not a date in 2050.
 */
const format = createFormatter({ locale, formats, timeZone })
const NOW = new Date('2026-09-07T12:00:00.000Z')
const labels = { pinned: 'Pinned', now: NOW }

describe('storyHref', () => {
  it('escapes an identifier, which is whatever a feed wrote', () => {
    expect(storyHref('stix', 'v1/2 beta?')).toBe('/news/stix/v1%2F2%20beta%3F')
  })
})

describe('toNewsView', () => {
  it('says whose picture a reader has to ask for', () => {
    expect(toNewsView(format, { id: 'x', title: 'X', sensitive: true }, labels).sensitive).toBe(true)
    expect(toNewsView(format, { id: 'x', title: 'X' }, labels)).not.toHaveProperty('sensitive')
  })

  it('words the date for an item in the past', () => {
    const view = toNewsView(format, { id: 'x', title: 'X', date: '2026-09-01T00:00:00.000Z' }, labels)

    expect(view.dateLabel).toBe('1 September 2026')
    expect(view.pinned).toBe(false)
  })

  it('calls an item dated after now pinned, in the caller’s word, rather than showing the date', () => {
    const view = toNewsView(format, { id: 'x', title: 'X', date: '2050-01-02T00:00:00.000Z' }, labels)

    expect(view.dateLabel).toBe('Pinned')
    expect(view.pinned).toBe(true)
  })

  it('leaves an undated item with no eyebrow and unpinned', () => {
    const view = toNewsView(format, { id: 'x', title: 'X' }, labels)

    expect(view.dateLabel).toBe('')
    expect(view.pinned).toBe(false)
  })

  it('shows the date as it is when nothing has been indexed to measure it against', () => {
    const view = toNewsView(
      format,
      { id: 'x', title: 'X', date: '2050-01-02T00:00:00.000Z' },
      { pinned: 'Pinned', now: null }
    )

    expect(view.dateLabel).toBe('2 January 2050')
    expect(view.pinned).toBe(false)
  })
})
