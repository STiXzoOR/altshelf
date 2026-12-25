/**
 * What the document looks like before React exists.
 *
 * The notices a reader has dismissed are here too: the server sends each line, and the stylesheet hides it by them. They
 * come last, because a value that cannot be read ends the script.
 *
 * §7.3 keeps the blur in localStorage rather than in a cookie: it decides how artwork is painted, not what a page
 * contains, and the server cannot know the answer, so the document boots with the default and this script corrects
 * it before first paint. Waiting for hydration instead would show sensitive artwork plainly for as long as that
 * takes, which is the one moment it must not be. The store is a cookie, because it chooses which page
 * an address means (ADR 0048), so the script knows nothing about it.
 *
 * Everything about it is shaped by running before anything else: no imports, no framework, no `document.write`,
 * and every read guarded. A throw here does not fail loudly — it stops the script, and the blur goes with it.
 */
import { SENSITIVE_MODES } from './preferences.ts'

export const PREFERENCE_SCRIPT_ID = 'altshelf-preferences'

/**
 * The allow-lists are written into the source rather than looked up, so the script has nothing to import, and the
 * first entry doubles as the fallback — an unrecognised value, unparseable JSON and a browser that refuses the
 * read all end at the same place.
 */
const SOURCE = `try {
  var root = document.documentElement
  var pick = function (key, allowed) {
    try {
      var stored = JSON.parse(localStorage.getItem(key))
      return allowed.indexOf(stored) === -1 ? allowed[0] : stored
    } catch (error) {
      return allowed[0]
    }
  }
  root.dataset.nsfw = pick('nsfw', ${JSON.stringify(SENSITIVE_MODES)})
  var dismissed = JSON.parse(localStorage.getItem('notices'))
  if (Array.isArray(dismissed)) root.dataset.dismissed = dismissed.join(' ')
} catch (error) {}`

export function PreferenceScript() {
  return <script id={PREFERENCE_SCRIPT_ID} dangerouslySetInnerHTML={{ __html: SOURCE }} />
}
