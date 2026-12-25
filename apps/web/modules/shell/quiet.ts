/** What a reader is in the middle of: a layer over the page, or a Get on its way. */
const OCCUPIED = [
  ...['dialog', 'alertdialog', 'menu', 'listbox'].map((role) => `[role="${role}"]:not([hidden])`),
  '[aria-haspopup][aria-expanded="true"]',
  '[aria-busy="true"]'
].join()

const FIELDS = 'input, textarea, [contenteditable]'

/** Whether the reader is in the middle of something. */
export const isOccupied = (): boolean =>
  document.querySelector(OCCUPIED) !== null || document.activeElement?.matches(FIELDS) === true

/** Whether something of ours that nobody asked for would get in the way now: a toast has to be read as well. */
export const isBusy = (): boolean => isOccupied() || document.querySelector('[data-slot="toast"]') !== null
