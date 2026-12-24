import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  countVisit,
  hasWebAppSwitch,
  installGuideOf,
  installPathOf,
  markOffered,
  shouldOfferInstall,
  wasOffered
} from '@/modules/shell/install-offer'

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'

describe('installPathOf', () => {
  it('never offers inside the installed app', () => {
    expect(installPathOf({ canInstall: true, hasGuide: true, standalone: true })).toBe('none')
  })

  it('replays the browser prompt where one exists', () => {
    expect(installPathOf({ canInstall: true, hasGuide: false, standalone: false })).toBe('prompt')
  })

  it('writes the steps where the browser has a way and no prompt', () => {
    expect(installPathOf({ canInstall: false, hasGuide: true, standalone: false })).toBe('instructions')
  })

  it('stays quiet where neither exists', () => {
    expect(installPathOf({ canInstall: false, hasGuide: false, standalone: false })).toBe('none')
  })
})

describe('installGuideOf', () => {
  it.each([
    ['an iPhone from iOS 27', 'menu', `${IOS} Version/27.0 Mobile/15E148 Safari/604.1`, 5],
    ['an iPhone on iOS 26', 'more', `${IOS} Version/26.2 Mobile/15E148 Safari/604.1`, 5],
    ['an iPhone before it, with Share in its bar', 'toolbar', `${IOS} Version/18.6 Mobile/15E148 Safari/604.1`, 5],
    ['an iPad, which says that it is a Mac', 'share', `${MAC} Version/27.0 Safari/605.1.15`, 5],
    ['Chrome on an iPhone', 'share', `${IOS} CriOS/143.0.7499.38 Mobile/15E148 Safari/604.1`, 5],
    ['Safari on a Mac', 'dock', `${MAC} Version/26.1 Safari/605.1.15`, 0],
    ['Safari on a Mac before macOS 14', undefined, `${MAC} Version/16.6 Safari/605.1.15`, 0],
    ['another browser on an iPhone', undefined, `${IOS} FxiOS/145.0 Mobile/15E148 Safari/605.1.15`, 5],
    ['a page inside an app', undefined, `${IOS} Mobile/15E148 Instagram 400.0.0`, 5],
    [
      'Chrome on a Mac',
      undefined,
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
      0
    ]
  ])('knows the way in %s', (_, guide, userAgent, touchPoints) => {
    expect(installGuideOf({ userAgent, touchPoints })).toBe(guide)
  })
})

describe('hasWebAppSwitch', () => {
  const CHROME = (system: string) =>
    `Mozilla/5.0 (${system} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.38 Mobile/15E148 Safari/604.1`

  it.each([
    ['an iPhone on iOS 26', true, `${IOS} Version/26.2 Mobile/15E148 Safari/604.1`],
    ['an iPhone before it', false, `${IOS} Version/18.6 Mobile/15E148 Safari/604.1`],
    ['an iPad on iPadOS 27', true, `${MAC} Version/27.0 Safari/605.1.15`],
    ['an iPad before iPadOS 26', false, `${MAC} Version/18.6 Safari/605.1.15`],
    ['Chrome on iOS 26', true, CHROME('iPhone; CPU iPhone OS 26_1')],
    ['Chrome on an iPad with iPadOS 27', true, CHROME('iPad; CPU OS 27_0')],
    ['Chrome before it', false, CHROME('iPhone; CPU iPhone OS 18_6')],
    ['Chrome that does not say', false, `${MAC} CriOS/143.0.7499.38 Safari/605.1.15`]
  ])('knows %s', (_, hasSwitch, userAgent) => {
    expect(hasWebAppSwitch(userAgent)).toBe(hasSwitch)
  })
})

describe('shouldOfferInstall', () => {
  it('never offers on a first visit', () => {
    expect(shouldOfferInstall({ visits: 1, offer: 'pending', path: 'instructions' })).toBe(false)
  })

  it('offers once, from the second visit', () => {
    expect(shouldOfferInstall({ visits: 2, offer: 'pending', path: 'instructions' })).toBe(true)
  })

  it('never offers twice', () => {
    expect(shouldOfferInstall({ visits: 9, offer: 'shown', path: 'prompt' })).toBe(false)
  })

  it('never offers what the device cannot do', () => {
    expect(shouldOfferInstall({ visits: 9, offer: 'pending', path: 'none' })).toBe(false)
  })
})

describe('what is remembered', () => {
  const MINUTE = 60_000

  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('counts a visit again after half an hour away, and not a second tab', () => {
    expect(countVisit(0)).toBe(1)
    expect(countVisit(20 * MINUTE)).toBe(1)
    // From the last page and not from the first.
    expect(countVisit(45 * MINUTE)).toBe(1)
    expect(countVisit(76 * MINUTE)).toBe(2)
  })

  it('keeps that it was offered', () => {
    expect(wasOffered()).toBe(false)
    markOffered()
    expect(wasOffered()).toBe(true)
  })

  it('takes every visit for the first, and the offer for made, where the browser keeps nothing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('refused', 'SecurityError')
    })

    expect(countVisit(0)).toBe(1)
    expect(wasOffered()).toBe(true)
  })
})
