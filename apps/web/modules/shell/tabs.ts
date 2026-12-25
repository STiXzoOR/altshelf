import { GameController03Icon, InternetAntenna02Icon, Layers01Icon, News01Icon } from '@hugeicons/core-free-icons'
import type { TabItem } from '@/components/storefront/tab-bar'
import type { CanonicalApp } from '@/data/hub-types'
import type { AppList } from '@/modules/hub/list-address'

/**
 * The site's four destinations (redesign §7.1), once: the bar at an iPhone's foot, the bar across an iPad's top and the
 * sidebar's first group all draw this list. News is not one of them; it is reached from Today.
 */
export type HubTab = 'today' | 'apps' | 'games' | 'sources'

/** Beside the four, not one of them. Its results are at `/apps`, whose address they always had. */
export const SEARCH_HREF = '/search'

export const GAMES_HREF = '/games'
/** Every game, as a list. `/games` is the page of shelves, so the list has its order in its address, whichever it is. */
export const GAMES_LIST: AppList = { path: GAMES_HREF, isPlain: false }
/** Apps and games as one list, which neither tab has: Today's shelves hold both. */
export const CATALOGUE_LIST: AppList = { path: '/catalogue', isPlain: true }

/** Every emulator, which is a list inside Games and not a tab. */
export const EMULATORS_HREF = '/games/emulators'

const TABS = [
  { id: 'today', href: '/', icon: News01Icon },
  { id: 'apps', href: '/apps', icon: Layers01Icon },
  { id: 'games', href: GAMES_HREF, icon: GameController03Icon },
  { id: 'sources', href: '/sources', icon: InternetAntenna02Icon }
] as const

/** Where the tabs lead. */
export const TAB_HREFS: readonly string[] = TABS.map((tab) => tab.href)

/** The tab an app's pages are in: Games for what `/games` lists, by the category the index run decided. */
export function appTab(app: Pick<CanonicalApp, 'category'>): HubTab {
  return app.category === 'games' ? 'games' : 'apps'
}

/** Where a tab leads, for a page inside it that has to lead there too. */
export const tabHref = (id: HubTab): string => TABS.find((tab) => tab.id === id)?.href ?? '/'

/** `words` is the `hub` namespace's reader. A page outside all four passes `undefined` and lights none. */
export function hubTabs(words: (key: HubTab) => string, current: HubTab | undefined): readonly TabItem[] {
  return TABS.map((tab) => ({ href: tab.href, label: words(tab.id), icon: tab.icon, current: tab.id === current }))
}
