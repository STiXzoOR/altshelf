import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import { SourceIcon } from '@/components/storefront/source-icon'
import { render } from '../../helpers/render'

/** A source's mark: round, with the same two fallbacks as an app's icon. */
describe('source-icon', () => {
  it('is round, and shows the initial under the artwork', () => {
    const view = render(<SourceIcon source={STIX} />)

    expect(view.container.querySelector('[data-slot="source-icon"]')).toHaveClass('rounded-full')
    expect(view.container.querySelector('[data-slot="source-icon-fallback"]')?.textContent).toBe('S')
  })

  it('paints the tile and the initial over an image that fails, so Chrome draws no broken-image glyph', () => {
    const view = render(<SourceIcon source={STIX} />)
    const image = view.container.querySelector('[data-slot="source-icon-image"]')

    expect(image).toHaveAttribute('data-initial', 'S')
    expect(image).toHaveClass(
      'before:absolute',
      'before:inset-0',
      'before:bg-muted',
      'after:content-[attr(data-initial)]'
    )
  })

  it('has no axe violations', async () => {
    const view = render(<SourceIcon source={FRINGE} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
