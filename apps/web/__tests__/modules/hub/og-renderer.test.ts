// @vitest-environment node
import type { Renderer } from '@takumi-rs/core'
import { text } from '@takumi-rs/helpers'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { SHARE_FONTS } from '@/lib/share-font'
import { CARD_FONT, rendererWith } from '@/modules/hub/og-renderer'
import nextConfig from '../../../next.config.ts'

const web = join(import.meta.dirname, '../../..')
const found = SHARE_FONTS.map((font) => ({ ...font, path: join(web, font.path) }))

/**
 * The fonts of the share cards beside the renderer's own. Nothing imports one, so a deployment has them only because the
 * configuration names them, and an upgrade of Next can move the one that is Next's.
 */
describe('the fonts for what the renderer’s own lacks', () => {
  it('travels with every share image', () => {
    expect(nextConfig.outputFileTracingIncludes).toMatchObject({
      '/**/opengraph-image': [
        './node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf',
        './assets/share-fonts/NotoSansGreek-Regular.ttf',
        './assets/share-fonts/NotoSansGreek-SemiBold.ttf'
      ]
    })
  })

  it('are each there, and the licence of the ones in the repository beside them', () => {
    for (const font of SHARE_FONTS) {
      expect(existsSync(join(web, font.path)), font.path).toBe(true)
    }
    expect(readFileSync(join(web, 'assets/share-fonts/OFL.txt'), 'utf8')).toContain('SIL OPEN FONT LICENSE')
  })

  /** The letters of a text that no font of a renderer has. */
  const lackedBy = async (renderer: Renderer, words: string): Promise<string[]> => {
    const lacked: string[] = []
    await renderer.measure(text(words, { fontFamily: CARD_FONT }), {
      width: 1200,
      height: 630,
      loadFallbacks: (fallbacks) => {
        lacked.push(...fallbacks.map((fallback) => fallback.grapheme))
        return []
      }
    })
    return lacked
  }

  it('have every letter of modern Greek, and what the other languages write', async () => {
    const renderer = await rendererWith(found)
    const greek = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ αβγδεζηθικλμνξοπρστυφχψως άέήίόύώϊϋΐΰ ΆΈΉΊΌΎΏΪΫ ; · « » … – ’'

    expect(await lackedBy(renderer, greek)).toEqual([])
    expect(await lackedBy(renderer, 'äöüßÄÖÜ áéíóúñ¿¡ àâçéèêëîïôùûœÿ ÀÉÊŒ ãõáéíóúâêôç „“ ‚‘')).toEqual([])
    expect(await lackedBy(renderer, '你')).toEqual(['你'])
  })

  it('are missed and not fatal where one is not there, and the others still draw', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const renderer = await rendererWith([{ name: 'None', path: 'no/such/font.ttf' }, ...found])

    expect(await lackedBy(renderer, 'Δέλτα')).toEqual([])
    expect(await renderer.render(text('Delta', {}), { width: 40, height: 40, format: 'png' })).not.toHaveLength(0)
    expect(said).toHaveBeenCalledOnce()
  })
})
