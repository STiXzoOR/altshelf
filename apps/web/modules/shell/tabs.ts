import { GameController03Icon, InternetAntenna02Icon, Layers01Icon, News01Icon } from '@hugeicons/core-free-icons'
import type { TabItem } from '@/components/storefront/tab-bar'

/**
 * The site's four destinations (redesign §7.1), once: the bar at an iPhone's foot, the bar across an iPad's top and the
 * sidebar's first group all draw this list. News is not one of them; it is reached from Today.
 */
export type HubTab = 'today' | 'apps' | 'games' | 'sources'

export const GAMES_HREF = '/games'
/** Every emulator, which is a list inside Games and not a tab. */
export const EMULATORS_HREF = '/games/emulators'

const TABS = [
  { id: 'today', href: '/', icon: News01Icon },
  { id: 'apps', href: '/apps', icon: Layers01Icon },
  { id: 'games', href: GAMES_HREF, icon: GameController03Icon },
  { id: 'sources', href: '/sources', icon: InternetAntenna02Icon }
] as const

/** `words` is the `hub` namespace's reader. A page outside all four passes `undefined` and lights none. */
export function hubTabs(words: (key: HubTab) => string, current: HubTab | undefined): readonly TabItem[] {
  return TABS.map((tab) => ({ href: tab.href, label: words(tab.id), icon: tab.icon, current: tab.id === current }))
}
