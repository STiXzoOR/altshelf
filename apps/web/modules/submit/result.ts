/**
 * What the submit action answers, and the one shape the form knows how to show.
 *
 * Every refusal is a name rather than a message, because the words belong to the page and its locale and not to
 * the action. The form maps each name to a sentence a visitor can act on; the action never sends prose. `invalid`
 * carries the field errors so the server's verdict lands on the same controls the browser's did — the server is
 * the last word on the shared schema (`docs/patterns/forms.md`).
 */
export type SubmitRefusal = 'declined' | 'pending' | 'unreachable' | 'unparseable' | 'rate-limited' | 'bot' | 'failed'

export type SubmitResult =
  | { ok: true; url: string }
  | { ok: false; reason: 'invalid'; errors: Record<string, string[]> }
  | { ok: false; reason: 'duplicate'; slug: string }
  | { ok: false; reason: SubmitRefusal }
