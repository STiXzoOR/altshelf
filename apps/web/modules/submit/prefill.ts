/**
 * An address for the submit form, from another page of this tab.
 *
 * In the tab's own storage and not in the form's address, because a page's address is counted and logged, and this one
 * may be something the reader decides not to send.
 */
const KEY = 'altshelf-submit-url'

export function offerAddress(address: string): void {
  try {
    sessionStorage.setItem(KEY, address)
  } catch {
    // The form then opens empty.
  }
}

export function offeredAddress(): string {
  try {
    return sessionStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function forgetOffer(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was kept.
  }
}
