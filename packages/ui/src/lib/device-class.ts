/**
 * The three device classes (redesign §4.1), for the few things a script has to decide: the shell a dialog or a popover
 * opens in. Everything else asks the `phone:`, `tablet:` and `desktop:` variants of `globals.css`, whose conditions these
 * are, word for word. Exactly one matches on any screen.
 */
export type DeviceClass = 'phone' | 'tablet' | 'desktop'

export const DESKTOP_QUERY = '(width >= 1000px) and (hover: hover) and (pointer: fine)'

export const PHONE_QUERY = `(not (${DESKTOP_QUERY})) and ((width < 740px) or (height < 600px))`

export const TABLET_QUERY = `(width >= 740px) and (height >= 600px) and (not (${DESKTOP_QUERY}))`
