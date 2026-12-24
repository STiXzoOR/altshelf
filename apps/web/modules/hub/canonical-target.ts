import type { CanonicalApp } from '@/data/hub-types'
import { type AppTarget, appTarget } from '@/modules/storefront/get-links'

/**
 * What the Get of an app's own page is for: whatever any copy of it installs with.
 *
 * The listing has the recommended copy's kinds alone, because that is what the page says of it. Where no store takes that
 * copy, Get takes the first that one does.
 */
export const canonicalTarget = (app: CanonicalApp): AppTarget => ({
  ...appTarget(app.listing),
  kinds: [...new Set(app.carriers.flatMap((carrier) => carrier.kinds))]
})
