import { Renderer } from '@takumi-rs/core'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SHARE_FONT } from '@/lib/share-font'

/** The renderer's own font, which has every weight. Anything it lacks is drawn from the one registered beside it. */
export const CARD_FONT = 'Geist'

/** A renderer that knows both fonts, or its own alone where the other is not there: a plainer card, and never none. */
export async function rendererWith(font: string): Promise<Renderer> {
  const renderer = new Renderer({})
  try {
    await renderer.registerFont({ name: 'Geist Wide', data: await readFile(font) })
  } catch (error) {
    console.error('The second font of the share cards could not be read.', error)
  }
  return renderer
}

let shared: Promise<Renderer> | undefined

/** The one renderer of the share cards, made for the first of them, because making it costs a native handle. */
export function cardRenderer(): Promise<Renderer> {
  shared ??= rendererWith(join(/* turbopackIgnore: true */ process.cwd(), SHARE_FONT))

  return shared
}
