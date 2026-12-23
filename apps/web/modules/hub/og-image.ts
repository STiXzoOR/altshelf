/**
 * One renderer for every Open Graph image.
 *
 * Module-level, because constructing it costs a native handle and every image on the site draws the same card at
 * the same size. §7.7's images are drawn when they are first asked for, and the edge keeps each until the
 * next deployment (ADR 0048).
 */
import { Renderer } from '@takumi-rs/core'
import type { Node } from '@takumi-rs/helpers'
import { withCache } from '@/lib/cache-headers'
import { OG_SIZE } from '@/modules/hub/og-card'

const renderer = new Renderer({})

export async function renderOgImage(node: Node): Promise<Response> {
  const png = await renderer.render(node, { ...OG_SIZE, format: 'png' })

  return withCache(new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } }))
}
