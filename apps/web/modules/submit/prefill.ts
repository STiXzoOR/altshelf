/**
 * What the submit form opens with: an address from another page of this tab, or what the reader typed before the form
 * closed.
 *
 * In the tab's own storage and not in the form's address, because a page's address is counted and logged, and this may
 * be something the reader decides not to send.
 */
import { RELATIONSHIPS } from './rules.ts'
import type { SubmitFormValues } from './schema.ts'

const OFFER = 'altshelf-submit-url'
const TYPED = 'altshelf-submit-form'

type Prefill = Partial<SubmitFormValues>

function read(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

function write(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    // The form then opens empty.
  }
}

function forget(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Nothing was kept.
  }
}

export function offerAddress(address: string): void {
  write(OFFER, address)
}

export function keepTyped(values: Prefill): void {
  write(TYPED, JSON.stringify(values))
}

export function forgetTyped(): void {
  forget(TYPED)
}

/** Every field is checked: the tab may hold what another version of the form wrote. */
function typed(): Prefill {
  let stored: unknown
  try {
    stored = JSON.parse(read(TYPED))
  } catch {
    stored = null
  }
  const fields = new Map<string, unknown>(Object.entries(stored ?? {}))
  const text = (name: string): string => {
    const value = fields.get(name)

    return typeof value === 'string' ? value : ''
  }
  const relationship = RELATIONSHIPS.find((known) => known === fields.get('relationship'))

  return {
    url: text('url'),
    handle: text('handle'),
    notes: text('notes'),
    ...(relationship === undefined ? {} : { relationship })
  }
}

/** An offered address wins, and what was said of another source goes with that one. Who the reader is stays. */
export function prefilled(): Prefill {
  const offered = read(OFFER)
  const kept = typed()

  return offered === '' ? kept : { url: offered, handle: kept.handle ?? '', notes: '' }
}

/** An offered address is good for one opening, and takes the place of what was kept. */
export function takeOffer(): void {
  if (read(OFFER) !== '') {
    forget(OFFER)
    keepTyped({ handle: typed().handle ?? '' })
  }
}
