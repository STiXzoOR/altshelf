// @vitest-environment node
import { text } from '@takumi-rs/helpers'
import { describe, expect, it, vi } from 'vitest'
import { SHARE_FONT } from '@/lib/share-font'
import { rendererWith } from '@/modules/hub/og-renderer'
import nextConfig from '../../../next.config.ts'

/**
 * The second font of the share cards is one Next carries for its own image renderer. Nothing imports it, so a deployment
 * has it only because the configuration names it, and an upgrade of Next can move it.
 */
describe('the font for what the renderer’s own lacks', () => {
  it('travels with every share image', () => {
    expect(nextConfig.outputFileTracingIncludes).toMatchObject({ '/**/opengraph-image': [`./${SHARE_FONT}`] })
  })

  it('is missed and not fatal where it is not there', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const renderer = await rendererWith('no/such/font.ttf')

    expect(await renderer.render(text('Delta', {}), { width: 40, height: 40, format: 'png' })).not.toHaveLength(0)
    expect(said).toHaveBeenCalledOnce()
  })
})
