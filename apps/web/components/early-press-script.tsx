/**
 * Keeps a press that comes before React listens, and hands it on.
 *
 * What is painted looks ready and is not. Until the page is hydrated a press on a button does nothing, and the reader has
 * to press again; a press on a link loads the site anew. On Apps that was half a second and more on a fast phone
 * (2026-12-25). This holds the last such press and repeats it until it gets through.
 *
 * Whether it got through is asked of the element itself. React marks an element as its own while it still waits for
 * something beside it, and stops every click on it until then: such a click never comes as far as the element. A link has
 * no address while the click is under way, because the browser would follow it when React has only stopped the click. It
 * loses the focus with its address, so it is given both back.
 *
 * A button is given up after five seconds: a sheet would open on a reader who has gone on to something else. A link is
 * followed by the browser after two and a half, as without this script. Any later press takes the place of the one that
 * is held. The empty listener for touches is what has Safari on an iPhone draw `:active`.
 */
export const EARLY_PRESS_SOURCE = `(function () {
  var BUTTON_MS = 5000, LINK_MS = 2500
  var held, since, timer, isOurs = false, arrived
  var isReacts = function (node) {
    for (var key in node) if (key.indexOf('__reactProps$') === 0) return true
    return false
  }
  var pressable = function (event) {
    var node = event.target && event.target.closest ? event.target.closest('a[href],button') : null
    if (!node || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
    if (node.tagName === 'BUTTON') return node.disabled || (node.type === 'submit' && node.form) ? null : node
    var isElsewhere = node.origin !== location.origin || node.target || node.hasAttribute('download')
    return isElsewhere || node.getAttribute('href').charAt(0) === '#' ? null : node
  }
  // Whether the click that has just begun gets as far as React's own listeners. To be asked once it is over.
  var follow = function (node) {
    var isThrough = false, href = node.getAttribute('href'), hadFocus = document.activeElement === node
    var giveBack = function () {
      if (href === null || node.hasAttribute('href')) return
      node.setAttribute('href', href)
      if (hadFocus && document.activeElement !== node) node.focus({ preventScroll: true })
    }
    var onArrival = function (event) {
      isThrough = isReacts(node)
      giveBack()
      if (!isThrough) event.preventDefault()
    }
    node.addEventListener('click', onArrival, { capture: true, once: true })
    if (href !== null) node.removeAttribute('href')
    return function () {
      node.removeEventListener('click', onArrival, true)
      giveBack()
      return isThrough
    }
  }
  var look = function () {
    if (!held) return
    var node = held, isLink = node.tagName === 'A', isLate = Date.now() - since > (isLink ? LINK_MS : BUTTON_MS)
    if (!node.isConnected || isLate) {
      held = undefined
      if (isLink) location.assign(node.href)
      return
    }
    if (isReacts(node)) {
      isOurs = true
      node.click()
      isOurs = false
      if (arrived()) {
        held = undefined
        return
      }
    }
    timer = setTimeout(look, 30)
  }
  document.addEventListener('click', function (event) {
    var node = pressable(event)
    if (isOurs) {
      arrived = node ? follow(node) : function () { return true }
      return
    }
    held = undefined
    clearTimeout(timer)
    if (!node) return
    var isThrough = follow(node)
    setTimeout(isThrough, 0)
    timer = setTimeout(function () {
      if (isThrough()) return
      held = node
      since = Date.now()
      look()
    }, 0)
  }, true)
  document.addEventListener('touchstart', function () {}, { passive: true })
})()`

export function EarlyPressScript() {
  return <script id='altshelf-early-press' dangerouslySetInnerHTML={{ __html: EARLY_PRESS_SOURCE }} />
}
