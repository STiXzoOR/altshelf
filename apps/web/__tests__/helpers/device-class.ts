export type DeviceClass = 'phone' | 'tablet' | 'desktop'

const DEVICES: readonly DeviceClass[] = ['phone', 'tablet', 'desktop']
const SHOWN = ['flex', 'block', 'inline-flex', 'grid']

/**
 * The part of the stylesheet that chooses a chrome, for jsdom, which loads none.
 *
 * All three chromes are in the markup and CSS shows one (redesign §4.1). Without this a test meets three navigations at
 * once, which no reader does: a query by role finds each tab three times, and axe reports landmarks that are never on
 * screen together. So whatever is `hidden` but for another device class is taken off the screen, as the browser would.
 */
export function paintAs(device: DeviceClass): void {
  const shownOn = (name: DeviceClass): string => SHOWN.map((display) => `.${name}\\:${display}`).join(', ')
  const others = DEVICES.filter((name) => name !== device)
  const style = document.head.querySelector('style[data-device]') ?? document.createElement('style')
  style.setAttribute('data-device', device)
  style.textContent = [
    `.hidden:is(${others.map(shownOn).join(', ')}):not(${shownOn(device)}) { display: none }`,
    `.${device}\\:hidden { display: none }`
  ].join('\n')
  document.head.append(style)
}
