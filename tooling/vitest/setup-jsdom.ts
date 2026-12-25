/// <reference lib="dom" />
import '@testing-library/jest-dom/vitest'

function isDisplayed(element: Element | null): boolean {
  return element === null || (getComputedStyle(element).display !== 'none' && isDisplayed(element.parentElement))
}

/**
 * What a popup asks of a browser and jsdom does not have.
 *
 * UI SDK shows its popups in the top layer and waits for their animations before it lets them go. jsdom has no top
 * layer, so showing and hiding are left to the `hidden` attribute the parts carry, and a popup that is open has to
 * be told apart from jsdom's own rule that a `popover` nobody showed is not displayed. A menu also scrolls the item the
 * keyboard reaches into view, and a dialog asks which of its buttons are visible before it focuses the first. jsdom lays
 * nothing out, so that is answered from the styles it does compute. Every entry gives way to jsdom's own the day it ships
 * one. A file that asks for the node environment has no `document` and needs none.
 */
if (typeof document !== 'undefined') {
  HTMLElement.prototype.showPopover ??= () => {}
  HTMLElement.prototype.hidePopover ??= () => {}
  Element.prototype.getAnimations ??= () => []
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.checkVisibility ??= function (this: Element, options) {
    const isSeen = options?.visibilityProperty !== true || getComputedStyle(this).visibility === 'visible'
    return this.isConnected && isDisplayed(this) && isSeen
  }

  // jsdom has no Web Animations, and UI SDK dims and nudges a sheet with them. One ends at once: `finished`
  // settles, so whatever waits on it goes on. Without it the call throws outside any test and fails the run.
  Element.prototype.animate ??= function animate() {
    const animation = Object.assign(new EventTarget(), {
      cancel: () => undefined,
      finish: () => undefined,
      pause: () => undefined,
      commitStyles: () => undefined,
      onfinish: null,
      playState: 'finished'
    })

    return Object.assign(animation, { finished: Promise.resolve(animation) }) as unknown as Animation
  }

  globalThis.ResizeObserver ??= class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }

  // Asked for by a sheet on a touch screen, which moves by scrolling.
  globalThis.IntersectionObserver ??= class {
    root = null
    rootMargin = ''
    scrollMargin = ''
    thresholds = []
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }

  const open = document.createElement('style')
  open.textContent = '[popover]:not([hidden]) { display: block !important }'
  document.head.append(open)
}
