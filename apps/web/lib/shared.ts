/**
 * What was shared to the installed app, between the service worker that receives it and the page that reads it.
 *
 * It stays on the device: the worker puts it in a cache of its own, and the page takes it out. It is in no address, so the
 * visit counter never sees it, and neither does our server while the worker is there to answer.
 */
export const SHARED_CACHE = 'shared'
export const SHARED_KEY = '/share'

export interface Shared {
  title?: string
  text?: string
  url?: string
}

/** What was shared last, or nothing. */
export async function readShared(): Promise<Shared | undefined> {
  const cache = await caches.open(SHARED_CACHE)
  const kept = await cache.match(SHARED_KEY)

  return (await kept?.json()) as Shared | undefined
}

export async function forgetShared(): Promise<void> {
  await (await caches.open(SHARED_CACHE)).delete(SHARED_KEY)
}
