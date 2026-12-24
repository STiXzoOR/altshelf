import { describe, expect, it } from 'vitest'
import type { LabelledNews } from '@altshelf/db/repository/news'
import type { AppRow } from '@altshelf/db/schema/apps'
import { toListing, toNewsItem } from '@/data/types'

/**
 * A row becomes a view here and nowhere else, so this is where a column that a page needs is proved to arrive.
 *
 * Milestone 4b added two: `beta`, because AltStore's own feed lists three apps twice with the same name and only
 * the flag tells them apart, and `tint`, because a hero and a feature card paint the publisher's colour (ADR 0040).
 */
const APP: AppRow = {
  sourceId: 'stix.example',
  bundleId: 'com.rileytestut.Delta.Beta',
  marketplaceId: null,
  name: 'Delta',
  subtitle: 'Classic games, one app',
  developer: 'Riley Testut',
  description: null,
  iconUrl: null,
  tint: 'oklch(0.6 0.2 20)',
  category: 'games',
  screenshots: null,
  permissions: null,
  beta: true,
  patreon: null,
  kinds: ['ipa'],
  latestVersion: '1.7.1',
  latestDate: null,
  minOs: null,
  size: null,
  iconBlur: null,
  localized: null
}

/** A source nobody flagged, whose feed claims nothing. */
const SOURCE = { flags: [], feedNsfw: false }

const NEWS: LabelledNews = {
  sourceId: 'stix.example',
  identifier: 'delta-1-7',
  date: new Date('2026-09-02T00:00:00.000Z'),
  title: 'Delta 1.7 brings Nintendo DS support',
  caption: null,
  tint: 'oklch(0.55 0.18 290)',
  imageUrl: null,
  url: null,
  appBundleId: 'com.rileytestut.Delta',
  notify: false,
  isMature: false
}

describe('toListing', () => {
  it('carries the beta flag, so a row can say what tells two same-named apps apart', () => {
    expect(toListing(APP, SOURCE).app.beta).toBe(true)
    expect(toListing({ ...APP, beta: false }, SOURCE).app.beta).toBe(false)
  })

  it("carries the publisher's tint as stored, and omits it when the feed had none", () => {
    expect(toListing(APP, SOURCE).app.tint).toBe('oklch(0.6 0.2 20)')
    expect(toListing({ ...APP, tint: null }, SOURCE).app).not.toHaveProperty('tint')
  })

  it('labels the copy by its own source, and blurs a mature one', () => {
    const app = toListing(APP, { flags: [], feedNsfw: true }).app
    expect(app.labels).toEqual(['mature', 'beta'])
    expect(app.sensitive).toBe(true)
  })

  it('blurs nothing that is only tweaked', () => {
    const app = toListing(APP, { flags: ['tweaked'], feedNsfw: false }).app
    expect(app.labels).toEqual(['tweaked', 'beta'])
    expect(app).not.toHaveProperty('sensitive')
  })
})

describe('toNewsItem', () => {
  it("carries the item's tint, and omits it when the publisher gave none", () => {
    expect(toNewsItem(NEWS)?.tint).toBe('oklch(0.55 0.18 290)')
    expect(toNewsItem({ ...NEWS, tint: null })).not.toHaveProperty('tint')
  })

  it('says that a mature item’s picture is asked for, and nothing for any other', () => {
    expect(toNewsItem({ ...NEWS, isMature: true })?.sensitive).toBe(true)
    expect(toNewsItem(NEWS)).not.toHaveProperty('sensitive')
  })
})
