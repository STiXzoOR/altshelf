/**
 * What was shared to the installed app, between the service worker that receives it and the page that reads it.
 *
 * It stays on the device: the worker puts it in a cache of its own, and the page takes it out. It is in no address, so
 * neither our server nor the visit counter ever sees it.
 */
export const SHARED_CACHE = 'shared'
export const SHARED_KEY = '/share'

export interface Shared {
  title?: string
  text?: string
  url?: string
}

/** What was shared last, once, or nothing. */
export async function takeShared(): Promise<Shared | undefined> {
  const cache = await caches.open(SHARED_CACHE)
  const kept = await cache.match(SHARED_KEY)
  await cache.delete(SHARED_KEY)

  return kept?.json()
}
