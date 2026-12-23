import { type Label, labelsOf } from '@altshelf/constants/labels'
import type { Kind } from '@altshelf/core/kinds'
import type { AppRow } from '../schema/apps.ts'
import type { CatalogRow } from '../schema/catalog.ts'
import type { SourceRow } from '../schema/sources.ts'

/** The columns of a listing that earn it a label. */
export type LabelledApp = Pick<AppRow, 'beta' | 'kinds' | 'patreon'>

/** The columns of a source that label everything it carries. */
export type LabellingSource = Pick<SourceRow, 'feedNsfw' | 'flags'>

const isKind = (value: string): value is Kind => value === 'pal' || value === 'ipa'

/** Whether the feed asks for a pledge, which `apps.patreon` keeps apart from the campaign's link (`upsert-source.ts`). */
const needsPledge = (patreon: unknown): boolean => typeof patreon === 'object' && patreon !== null && 'terms' in patreon

/** The labels of one source's copy of an app (redesign spec §7.8, ADR 0047). */
export const listingLabels = (app: LabelledApp, source: LabellingSource): Label[] =>
  labelsOf({
    flags: source.flags,
    feedNsfw: source.feedNsfw,
    beta: app.beta,
    kinds: app.kinds.filter(isKind),
    patreon: needsPledge(app.patreon)
  })

/** The columns of a catalogue row that say what its recommended copy is labelled. */
export type LabelledRow = Pick<CatalogRow, 'flags' | 'kinds' | 'labels'>

/**
 * The labels the run decided for a row's recommended copy.
 *
 * A build can render a snapshot older than the column, whose rows have no answer yet. The carriers' joined flags stand
 * in until the next run: that labels too much, and too little would show mature artwork without its blur.
 */
export const catalogLabels = (row: LabelledRow): readonly Label[] =>
  row.labels ??
  labelsOf({ flags: row.flags, feedNsfw: false, beta: false, kinds: row.kinds.filter(isKind), patreon: false })

/** Whether a source labels everything it carries mature. */
export const isMatureSource = (source: LabellingSource): boolean =>
  labelsOf({ flags: source.flags, feedNsfw: source.feedNsfw, beta: false, kinds: [], patreon: false }).includes(
    'mature'
  )

/**
 * Whether an upgrade has asked for this feed to be read again and no run has managed to (`snapshot/upgrade.ts`). Its
 * `feed_nsfw` is then the column's default and not the feed's word.
 */
export const isUnread = (source: Pick<SourceRow, 'contentHash' | 'lastChangedAt'>): boolean =>
  source.contentHash === null && source.lastChangedAt !== null
