import { GameController03Icon, InternetAntenna02Icon, Layers01Icon, News01Icon } from '@hugeicons/core-free-icons'
import { describe, expect, it } from 'vitest'
import { GAMES_HREF, hubTabs } from '@/modules/shell/tabs'

/** The site's four destinations (redesign §7.1), for the tab bars and for the sidebar. */
const words = (key: string) => `hub.${key}`

describe('hubTabs', () => {
  it('lists Today, Apps, Games and Sources in that order, with their glyphs', () => {
    const tabs = hubTabs(words, undefined)

    expect(tabs.map((tab) => tab.label)).toEqual(['hub.today', 'hub.apps', 'hub.games', 'hub.sources'])
    expect(tabs.map((tab) => tab.href)).toEqual(['/', '/apps', GAMES_HREF, '/sources'])
    expect(tabs.map((tab) => tab.icon)).toEqual([News01Icon, Layers01Icon, GameController03Icon, InternetAntenna02Icon])
    expect(GAMES_HREF).toBe('/categories/games')
  })

  it('marks the one the reader is in, and none outside all four', () => {
    expect(hubTabs(words, 'games').map((tab) => tab.current)).toEqual([false, false, true, false])
    expect(hubTabs(words, undefined).some((tab) => tab.current)).toBe(false)
  })
})
