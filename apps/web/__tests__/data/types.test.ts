import { describe, expect, it } from 'vitest'
import type { AppRow } from '@altshelf/db/schema/apps'
import type { NewsRow } from '@altshelf/db/schema/news'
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
  localized: null,
  search: ''
}

const NEWS: NewsRow = {
  sourceId: 'stix.example',
  identifier: 'delta-1-7',
  date: new Date('2026-09-02T00:00:00.000Z'),
  title: 'Delta 1.7 brings Nintendo DS support',
  caption: null,
  tint: 'oklch(0.55 0.18 290)',
  imageUrl: null,
  url: null,
  appBundleId: 'com.rileytestut.Delta',
  notify: false
}

describe('toListing', () => {
  it('carries the beta flag, so a row can say what tells two same-named apps apart', () => {
    expect(toListing(APP).app.beta).toBe(true)
    expect(toListing({ ...APP, beta: false }).app.beta).toBe(false)
  })

  it("carries the publisher's tint as stored, and omits it when the feed had none", () => {
    expect(toListing(APP).app.tint).toBe('oklch(0.6 0.2 20)')
    expect(toListing({ ...APP, tint: null }).app).not.toHaveProperty('tint')
  })
})

describe('toNewsItem', () => {
  it("carries the item's tint, and omits it when the publisher gave none", () => {
    expect(toNewsItem(NEWS)?.tint).toBe('oklch(0.55 0.18 290)')
    expect(toNewsItem({ ...NEWS, tint: null })).not.toHaveProperty('tint')
  })
})
