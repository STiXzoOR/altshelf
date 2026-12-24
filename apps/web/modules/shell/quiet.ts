/** What a reader is in the middle of: a layer over the page, a Get on its way, or a toast that has to be read. */
const BUSY = [
  ...['dialog', 'alertdialog', 'menu', 'listbox'].map((role) => `[role="${role}"]:not([hidden])`),
  '[aria-haspopup][aria-expanded="true"]',
  '[aria-busy="true"]',
  '[data-slot="toast"]'
].join()

const FIELDS = 'input, textarea, [contenteditable]'

/** Whether something of ours that nobody asked for would get in the way now. */
export const isBusy = (): boolean =>
  document.querySelector(BUSY) !== null || document.activeElement?.matches(FIELDS) === true
