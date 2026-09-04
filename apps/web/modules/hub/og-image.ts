/**
 * One renderer for every Open Graph image.
 *
 * Module-level, because constructing it costs a native handle and every image on the site draws the same card at
 * the same size. §7.7's images are generated at request time and cached under the page's own tag, so the cost
 * that matters is the second request rather than the first.
 */
import { Renderer } from '@takumi-rs/core'
import type { Node } from '@takumi-rs/helpers'
import { OG_SIZE } from '@/modules/hub/og-card'

const renderer = new Renderer({})

export async function renderOgImage(node: Node): Promise<Response> {
  const png = await renderer.render(node, { ...OG_SIZE, format: 'png' })

  return new Response(new Uint8Array(png), {
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=0, must-revalidate' }
  })
}
