import type { DeviceClass } from './stylesheet.ts'

/**
 * The screens AltShelf is reviewed at (redesign §4.1): one for each chrome, and a phone on its side, which is wide and
 * still a phone. The layout spec, the captures and the storefront review all read this list.
 *
 * `isMobile` is what makes Chromium answer as a touch device. Playwright's WebKit takes it and still reports a mouse, so
 * a spec asks the page which class it is before it trusts a screen.
 */
export interface DeviceScreen {
  name: DeviceClass | 'phone-landscape'
  /** The class whose chrome this screen gets. */
  is: DeviceClass
  viewport: { width: number; height: number }
  hasTouch: boolean
  isMobile: boolean
}

export const DEVICE_CLASSES: readonly DeviceScreen[] = [
  { name: 'phone', is: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  { name: 'tablet', is: 'tablet', viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true },
  { name: 'desktop', is: 'desktop', viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false },
  { name: 'phone-landscape', is: 'phone', viewport: { width: 900, height: 400 }, hasTouch: true, isMobile: true }
]
