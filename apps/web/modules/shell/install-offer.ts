/**
 * Add to Home Screen: which way there is, and when it is offered (redesign §7.4). Nothing here draws.
 */

/** The browser's own prompt, the steps in words, or nothing to offer. */
export type InstallPath = 'prompt' | 'instructions' | 'none'

/**
 * Whose steps, in a browser that has a way and no prompt.
 *
 * - `menu` and `more`: an iPhone's Safari, from iOS 27 and on iOS 26. Share is in the menu beside the address, which is
 *   drawn as three lines and as three dots. A reader who moved the tabs has Share in the bar, and nothing tells a page.
 * - `share`: an iPad's Safari, and Chrome on either, with Share beside the address.
 * - `toolbar`: an iPhone's Safari before iOS 26, with Share in the bar under the page.
 * - `dock`: Safari on a Mac, from macOS 14.
 *
 * Checked on 2026-12-24 in the iPhone and iPad User Guides ("Turn a website into an app in Safari"), Apple's article
 * 104996 for the Mac and Google's "Use web apps" for Chrome. No other browser on iOS documents a way, so none is given.
 */
export type InstallGuide = 'menu' | 'more' | 'share' | 'toolbar' | 'dock'

interface Browser {
  userAgent: string
  touchPoints: number
}

/** Safari ends its name here. Every other browser on iOS, and an app that shows a page, has a word more or fewer. */
const SAFARI = /\(KHTML, like Gecko\) Version\/(\d+)[\d.]* (?:Mobile\/\w+ )?Safari\/[\d.]+$/

const FIRST_DOCK_SAFARI = 17
const FIRST_MORE_SAFARI = 26
const FIRST_MENU_SAFARI = 27

export function installGuideOf(browser: Browser): InstallGuide | undefined {
  const isPhone = /\(iPhone|\(iPod/.test(browser.userAgent)
  const isMac = browser.userAgent.includes('(Macintosh')
  // An iPad says that it is a Mac, and no Mac has a touch screen.
  const isPad = browser.userAgent.includes('(iPad') || (isMac && browser.touchPoints > 1)
  if ((isPhone || isPad) && browser.userAgent.includes(' CriOS/')) {
    return 'share'
  }

  const version = Number(SAFARI.exec(browser.userAgent)?.[1] ?? 0)
  if (version === 0) {
    return undefined
  }
  if (isPad) {
    return 'share'
  }
  if (isPhone) {
    return version >= FIRST_MENU_SAFARI ? 'menu' : version >= FIRST_MORE_SAFARI ? 'more' : 'toolbar'
  }

  return isMac && version >= FIRST_DOCK_SAFARI ? 'dock' : undefined
}

const FIRST_SWITCH_VERSION = 26

/**
 * Whether the last step has the switch "Open as Web App", which came with iOS and iPadOS 26. Without it the reader gets a
 * bookmark. Safari's own version says so, and Chrome's name has the system's. Where neither does, the switch is on by
 * itself, and nothing is lost by not naming it.
 */
export function hasWebAppSwitch(userAgent: string): boolean {
  const version = userAgent.includes(' CriOS/')
    ? /\((?:iPhone|iPad|iPod)[^)]* OS (\d+)_/.exec(userAgent)?.[1]
    : SAFARI.exec(userAgent)?.[1]

  return Number(version ?? 0) >= FIRST_SWITCH_VERSION
}

interface InstallFacts {
  /** The browser has said that it can. */
  canInstall: boolean
  hasGuide: boolean
  /** This is the installed app. */
  standalone: boolean
}

export function installPathOf(facts: InstallFacts): InstallPath {
  if (facts.standalone) {
    return 'none'
  }

  return facts.canInstall ? 'prompt' : facts.hasGuide ? 'instructions' : 'none'
}

const INSTALL_OFFER_AFTER_VISITS = 2

interface OfferFacts {
  visits: number
  offer: 'pending' | 'shown'
  path: InstallPath
}

export const shouldOfferInstall = (facts: OfferFacts): boolean =>
  facts.path !== 'none' && facts.offer === 'pending' && facts.visits >= INSTALL_OFFER_AFTER_VISITS

const VISITS = 'install-visits'
const OFFER = 'install-offer'

/** Away for longer than this, a reader who comes back is on another visit. */
const VISIT_ENDS_MS = 30 * 60 * 1000

/**
 * Counts Today's visits on this device, and answers which this one is.
 *
 * By time, because a tab is not a visit: two opened together are one, and Safari keeps the same one for weeks.
 */
export function countVisit(now: number = Date.now()): number {
  try {
    const [count = 0, last = 0] = (localStorage.getItem(VISITS) ?? '').split(' ').map(Number)
    const visits = count > 0 && now - last <= VISIT_ENDS_MS ? count : count + 1
    localStorage.setItem(VISITS, `${visits} ${now}`)
    return visits
  } catch {
    return 1
  }
}

/** Whether it was offered, by itself or because the reader asked. Where nothing can be kept it counts as made. */
export function wasOffered(): boolean {
  try {
    return localStorage.getItem(OFFER) !== null
  } catch {
    return true
  }
}

export function markOffered(): void {
  try {
    localStorage.setItem(OFFER, 'shown')
  } catch {
    // Then it is never offered at all.
  }
}
