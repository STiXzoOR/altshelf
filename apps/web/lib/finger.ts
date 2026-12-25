/**
 * Work that draws something by itself waits for the finger.
 *
 * Safari on an iPhone gives a tap no click where something that answers to clicks has come into the page since the touch,
 * however far from the screen: it takes the tap for a pointer passing over (iOS 27.0, 2026-12-25). So what the reader has not asked for,
 * as the rest of a shelf or the layout's tab bar, is drawn before a touch or after its click, and never between them. What
 * answers the press is drawn in the click itself.
 *
 * It is the commit that must not fall between them, so whoever draws here does it in `flushSync`.
 *
 * A timer set as the finger lands would hold up the click of a link, so there is none.
 */

/** How long a click can come after the finger has lifted: 40 to 65 ms, and 148 on a phone that is busy. */
const CLICK_COMES_MS = 300

let isDown = false
let lifting: ReturnType<typeof setTimeout> | undefined
const waiting = new Set<() => void>()

function lift(): void {
  isDown = false
  for (const run of waiting) {
    waiting.delete(run)
    run()
  }
}

/** After the event, so that what the click does comes first. */
function liftIn(milliseconds: number): void {
  if (isDown) {
    clearTimeout(lifting)
    lifting = setTimeout(lift, milliseconds)
  }
}

if (typeof document !== 'undefined') {
  const options = { capture: true, passive: true }
  document.addEventListener(
    'touchstart',
    () => {
      isDown = true
      clearTimeout(lifting)
    },
    options
  )
  document.addEventListener('touchend', () => liftIn(CLICK_COMES_MS), options)
  document.addEventListener('touchcancel', () => liftIn(CLICK_COMES_MS), options)
  document.addEventListener('click', () => liftIn(0), options)
  // A finger that scrolls is no tap.
  document.addEventListener('scroll', () => liftIn(0), options)
}

/** Runs it at once, or after the tap that has begun, and returns what takes that back. */
export function whenLifted(run: () => void): () => void {
  if (isDown) {
    waiting.add(run)
  } else {
    run()
  }

  return () => waiting.delete(run)
}
