/**
 * What every page draws, or fetches with the tabs it has ahead, loaded once with the root layout.
 *
 * The bundler leaves out of a page's files only what the layouts above it have. Without this each route has its own copy
 * of these, and a reader downloads them again with every tab that is fetched ahead: the page's frame three times and the
 * store's pill five. Before adding to it, measure both: what a page loads altogether, which should fall, and the first
 * load of Today (`pnpm size:copies`), which should not grow by more than that.
 */
import { listenForInstallPrompt } from '@altshelf/ui/hooks/use-install-prompt'
import '@altshelf/ui/brand/logo-mark'
import '@altshelf/ui/components/badge'
import '@altshelf/ui/components/icon'
import '@altshelf/ui/components/item'
import '@/components/storefront/ambient'
import '@/components/storefront/app-icon'
import '@/components/storefront/art-image'
import '@/components/storefront/back-link'
import '@/components/storefront/intent-link'
import '@/components/storefront/lockup-strip'
import '@/components/storefront/page-message'
import '@/components/storefront/page-title'
import '@/components/storefront/section-header'
import '@/components/storefront/shelf'
import '@/components/storefront/source-icon'
import '@/hooks/use-copy'
import '@/modules/hub/chrome'
import '@/modules/hub/closest-matches'
import '@/modules/hub/failed-page'
import '@/modules/hub/hub-search-field'
import '@/modules/hub/not-found-page'
import '@/modules/hub/search-params'
import '@/modules/hub/use-suggestions'
import '@/modules/shell/store-pill'
import '@/modules/storefront/get-links'

// Chromium says that it can install the site once, on whichever page a visit begins.
listenForInstallPrompt()
