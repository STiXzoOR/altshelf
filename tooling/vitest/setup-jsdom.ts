/// <reference lib="dom" />
import '@testing-library/jest-dom/vitest'

/**
 * What a popup asks of a browser and jsdom does not have.
 *
 * UI SDK shows its popups in the top layer and waits for their animations before it lets them go. jsdom has no top
 * layer, so showing and hiding are left to the `hidden` attribute the parts carry, and a popup that is open has to
 * be told apart from jsdom's own rule that a `popover` nobody showed is not displayed. A menu also scrolls the item the
 * keyboard reaches into view. Every entry gives way to
 * jsdom's own the day it ships one. A file that asks for the node environment has no `document` and needs none.
 */
if (typeof document !== 'undefined') {
  HTMLElement.prototype.showPopover ??= () => {}
  HTMLElement.prototype.hidePopover ??= () => {}
  Element.prototype.getAnimations ??= () => []
  Element.prototype.scrollIntoView ??= () => {}

  globalThis.ResizeObserver ??= class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }

  const open = document.createElement('style')
  open.textContent = '[popover]:not([hidden]) { display: block !important }'
  document.head.append(open)
}
