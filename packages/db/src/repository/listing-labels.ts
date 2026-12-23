import { type Label, labelsOf } from '@altshelf/constants/labels'
import type { Kind } from '@altshelf/core/kinds'
import type { AppRow } from '../schema/apps.ts'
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
