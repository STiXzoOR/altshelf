/** The worker's half of `share_target`: it takes the shared link before it leaves the device. */
import { SHARED_CACHE, SHARED_KEY } from '../shared.ts'

const FIELDS = ['title', 'text', 'url'] as const

export async function keepShared(request: Request): Promise<Response> {
  try {
    const form = new URLSearchParams(await request.text())
    const shared = Object.fromEntries(FIELDS.flatMap((field) => (form.has(field) ? [[field, form.get(field)]] : [])))
    const cache = await caches.open(SHARED_CACHE)
    await cache.put(SHARED_KEY, Response.json(shared))
  } catch {
    // The page then says that there is no link to open.
  }

  // 303 turns the request into a plain visit, and a reload of the page sends nothing again.
  return new Response(null, { status: 303, headers: { location: '/share' } })
}
