/**
 * Hands a link to whichever app on the device reads it.
 *
 * A custom scheme is never the router's to follow, and leaving for it does not unload the page.
 */
export function openLink(href: string): void {
  window.location.assign(href)
}
