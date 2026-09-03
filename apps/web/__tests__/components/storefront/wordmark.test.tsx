import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Wordmark } from '@/components/storefront/wordmark'
import { render } from '../../helpers/render'

/** A source's name as its lockup: the first word carries the brand face, the rest trails it. */

describe('wordmark', () => {
  it('splits the name into a mark and its tail', () => {
    const view = render(<Wordmark name='STiX Apps' />)

    expect(view.container.querySelector('[data-slot="wordmark-mark"]')).toHaveTextContent('STiX')
    expect(view.container.querySelector('[data-slot="wordmark-tail"]')).toHaveTextContent('Apps')
  })

  it('renders a one-word name with no tail at all rather than an empty one', () => {
    const view = render(<Wordmark name='Delta' />)

    expect(view.container.querySelector('[data-slot="wordmark-tail"]')).toBeNull()
  })

  it('reads as the whole name, not as two fragments', () => {
    // The split is typographic. The space between the halves is a real character rather than a flex gap, so the
    // lockup's text is the name; a reader hearing "STiX" then "Apps" has been told a layout decision instead.
    const view = render(<Wordmark name='STiX Apps' />)

    expect(view.container.querySelector('[data-slot="wordmark"]')).toHaveTextContent('STiX Apps')
  })

  it('collapses the whitespace a feed put in the middle of a name', () => {
    const view = render(<Wordmark name='  STiX   Apps  ' />)

    expect(view.container.querySelector('[data-slot="wordmark-mark"]')).toHaveTextContent('STiX')
    expect(view.container.querySelector('[data-slot="wordmark-tail"]')).toHaveTextContent('Apps')
  })

  it('has no axe violations', async () => {
    const view = render(<Wordmark name='STiX Apps' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
