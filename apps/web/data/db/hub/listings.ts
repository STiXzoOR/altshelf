/** The catalogue's rows as the pages want them: a row on a shelf, and a source that carries an app. */
import type { CarrierView, Listing } from '@altshelf/constants/catalog'
import type { Kind } from '@altshelf/core/kinds'
import type { catalog } from '@altshelf/db/repository/catalog'
import { catalogLabels } from '@altshelf/db/repository/listing-labels'
import type { CatalogRow } from '@altshelf/db/schema/catalog'
import { asScreenshots, toSourceView } from '../../types.ts'

/** `pal` and `ipa` are the whole set; anything else in the column was written by a schema that has moved on. */
export const asKinds = (values: readonly string[]): readonly Kind[] =>
  values.filter((value): value is Kind => value === 'pal' || value === 'ipa')

/**
 * A catalogue row as a row on a shelf.
 *
 * Deliberately thinner than a source's listing: the catalogue keeps one row per bundle id and holds no subtitle,
 * developer or screenshots, because those belong to whichever source's listing is canonical. A shelf shows an
 * icon and a name, so this is everything a shelf needs and nothing it does not.
 */
export const toCatalogListing = (row: CatalogRow): Listing => {
  const labels = catalogLabels(row)
  return {
    app: {
      bundleId: row.bundleId,
      name: row.name,
      ...(row.subtitle === null ? {} : { subtitle: row.subtitle }),
      ...(row.developer === null ? {} : { developer: row.developer }),
      ...(row.iconUrl === null ? {} : { iconUrl: row.iconUrl }),
      ...(row.category === null ? {} : { category: row.category }),
      ...(row.tint === null ? {} : { tint: row.tint }),
      beta: labels.includes('beta'),
      labels,
      ...(labels.includes('mature') ? { sensitive: true } : {}),
      screenshots: asScreenshots(row.screenshots)
    },
    kinds: asKinds(row.kinds)
  }
}

/**
 * A listing with the blur its catalogue row has. The row can be mature where the copy is not known to be, while the
 * copy's feed has not been read since an upgrade, and an app's page must not show what its shelf blurs.
 */
export const withRowBlur = (listing: Listing, row: CatalogRow): Listing =>
  listing.app.sensitive === true || !catalogLabels(row).includes('mature')
    ? listing
    : { ...listing, app: { ...listing.app, labels: ['mature', ...listing.app.labels], sensitive: true } }

/**
 * One carrier, as the available-from list shows it.
 *
 * `installHref` goes to that source's own page for the app rather than to a download: AltShelf hosts nothing, and
 * the install itself is the publisher's page and the reader's client.
 */
export const toCarrierView = (
  carrier: Awaited<ReturnType<typeof catalog.carriers>>[number],
  bundleId: string
): CarrierView => ({
  source: toSourceView(carrier.source),
  ...(carrier.version === null ? {} : { version: carrier.version }),
  canonical: carrier.canonical,
  labels: carrier.labels,
  kinds: asKinds(carrier.kinds),
  installHref: `/sources/${carrier.source.slug}/apps/${encodeURIComponent(bundleId)}`,
  feedUrl: carrier.source.url,
  hasPalApp: carrier.hasPalApp,
  hasOtherApp: carrier.hasOtherApp,
  ...(carrier.downloadUrl === null ? {} : { downloadUrl: carrier.downloadUrl }),
  ...(carrier.size === null || carrier.size === 0 ? {} : { size: carrier.size })
})
