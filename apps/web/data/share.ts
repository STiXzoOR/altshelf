/**
 * The seam the share cards ask whose artwork they may show through.
 *
 * Beside `hub.ts` and `repository.ts`, because a page never asks this: it blurs mature artwork and lets the reader lift
 * the blur, and a picture in somebody's chat cannot be lifted.
 */
import { shownAppsOf, shownSourcesOf } from './db/share.ts'

export interface ShareRepository {
  /** The sources among these that are not mature, and whose feed has been read since the last upgrade. */
  shownSources(slugs: readonly string[]): Promise<ReadonlySet<string>>
  /** The apps among these that are not mature, from a recommended source of which the same is true. */
  shownApps(bundleIds: readonly string[]): Promise<ReadonlySet<string>>
}

export function share(): ShareRepository {
  return { shownSources: shownSourcesOf, shownApps: shownAppsOf }
}
