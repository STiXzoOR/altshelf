/**
 * Keeps a press that comes before React listens, and hands it on.
 *
 * What is painted looks ready and is not: until the page is hydrated a press on a button does nothing, and the reader has
 * to press again. On Apps that was half a second and more on a fast phone (2026-12-25). This holds the last such press
 * and repeats it once React has the button, which it marks with its own properties. React repeats some presses by itself,
 * where it can hydrate what was pressed at once: then the button is React's by the end of the press, and nothing is held.
 *
 * Buttons alone, because a browser follows a link without any help. For five seconds at most: after that a sheet would
 * open on a reader who has gone on to something else.
 *
 * The empty listener for touches is what has Safari on an iPhone draw `:active`.
 */
export const EARLY_PRESS_SOURCE = `(function(){
  var held, until, timer
  var isLive = function (node) {
    for (var key in node) if (key.indexOf('__reactProps$') === 0) return true
    return false
  }
  var look = function () {
    if (!held.isConnected || Date.now() > until) held = undefined
    else if (isLive(held)) { var button = held; held = undefined; setTimeout(function () { button.click() }, 50) }
    else timer = setTimeout(look, 30)
  }
  var pressed
  document.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('button') : null
    pressed = button && !button.disabled && !isLive(button) ? button : undefined
  }, true)
  window.addEventListener('click', function () {
    if (pressed && !isLive(pressed)) {
      held = pressed
      until = Date.now() + 5000
      clearTimeout(timer)
      look()
    }
    pressed = undefined
  })
  document.addEventListener('touchstart', function () {}, { passive: true })
})()`

export function EarlyPressScript() {
  return <script id='altshelf-early-press' dangerouslySetInnerHTML={{ __html: EARLY_PRESS_SOURCE }} />
}
