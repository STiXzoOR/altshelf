import { Renderer } from '@takumi-rs/core'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SHARE_FONTS } from '@/lib/share-font'

/** The renderer's own font, which has every weight. Anything it lacks is drawn from the ones registered beside it. */
export const CARD_FONT = 'Geist'

interface ShareFont {
  name: string
  path: string
}

/** A renderer that knows these fonts beside its own, without the ones that are not there: a plainer card, and never none. */
export async function rendererWith(fonts: readonly ShareFont[]): Promise<Renderer> {
  const renderer = new Renderer({})
  for (const font of fonts) {
    try {
      await renderer.registerFont({ name: font.name, data: await readFile(font.path) })
    } catch (error) {
      console.error('A font of the share cards could not be read.', error)
    }
  }
  return renderer
}

let shared: Promise<Renderer> | undefined

/** The one renderer of the share cards, made for the first of them, because making it costs a native handle. */
export function cardRenderer(): Promise<Renderer> {
  const root = process.cwd()
  shared ??= rendererWith(
    SHARE_FONTS.map((font) => ({ ...font, path: join(/* turbopackIgnore: true */ root, font.path) }))
  )

  return shared
}
