/**
 * What every page draws, loaded once with the root layout.
 *
 * The bundler leaves out of a page's files only what the layouts above it have. Without this each route has its own copy
 * of these, which a reader downloads again on every kind of page: 18 KB over the site, once the Get panel, which loads
 * later, had begun to use them too. Before adding to it, measure both: `pnpm size-limit`, which should fall, and the first
 * load of Today, which should not grow.
 */
import { listenForInstallPrompt } from '@altshelf/ui/hooks/use-install-prompt'
import '@altshelf/ui/components/icon'
import '@/components/storefront/app-icon'
import '@/components/storefront/back-link'
import '@/components/storefront/intent-link'
import '@/modules/hub/use-suggestions'

// Chromium says that it can install the site once, on whichever page a visit begins.
listenForInstallPrompt()
