import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Sensitive } from '@/components/storefront/sensitive'
import { render } from '../../helpers/render'

/** Artwork from a source a reviewer flagged, behind a blur the reader chooses to lift. */

describe('sensitive', () => {
  it('renders what it was given', () => {
    render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )

    expect(screen.getByAltText('Cover')).toBeInTheDocument()
  })

  it('blurs from the document preference rather than from JavaScript', () => {
    // The boot script sets `html[data-nsfw]` before paint. If the blur needed JavaScript the artwork would be
    // visible for as long as hydration takes, which is the one moment it must not be.
    const view = render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )

    expect(view.container.querySelector('[data-slot="sensitive-content"]')?.className).toContain(
      'in-data-[nsfw=blur]:blur-xl'
    )
  })

  it('offers a control that says what it will reveal', () => {
    render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )

    expect(screen.getByRole('button', { name: 'Show artwork' })).toBeInTheDocument()
  })

  it('lifts the blur when that control is used, by keyboard as well as by pointer', async () => {
    const view = render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )

    await userEvent.tab()
    await userEvent.keyboard('{Enter}')

    expect(view.container.querySelector('[data-slot="sensitive"]')).toHaveAttribute('data-revealed', 'true')
    expect(screen.queryByRole('button', { name: 'Show artwork' })).toBeNull()
  })

  it('takes the focus from the control that goes away under it', async () => {
    const view = render(
      <Sensitive revealLabel='Show this artwork'>
        <p>artwork</p>
      </Sensitive>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show this artwork' }))

    expect(view.container.querySelector('[data-slot="sensitive"]')).toHaveFocus()
  })

  it('is blurred again on the next page, because revealing is not a preference', async () => {
    const first = render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Show artwork' }))
    first.unmount()

    const second = render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )

    expect(second.container.querySelector('[data-slot="sensitive"]')).not.toHaveAttribute('data-revealed')
  })

  it('shows a glyph alone in a tile, and the words only where the caller says there is room', () => {
    // A row's icon is 56 pixels wide, and "Show this artwork" laid across it read as a stray line of text over
    // every flagged icon. The control keeps its name for a reader either way.
    const tile = render(
      <Sensitive revealLabel='Show this artwork'>
        <img alt='' src='https://example.com/a.png' />
      </Sensitive>
    )
    expect(tile.container.querySelector('[data-slot="sensitive-reveal"] svg')).not.toBeNull()
    expect(tile.container.querySelector('[data-slot="sensitive-reveal-label"]')).toHaveClass('sr-only')
    expect(screen.getByRole('button', { name: 'Show this artwork' })).toBeInTheDocument()

    const hero = render(
      <Sensitive revealLabel='Show this artwork' labelled>
        <img alt='' src='https://example.com/a.png' />
      </Sensitive>
    )
    expect(hero.container.querySelector('[data-slot="sensitive-reveal-label"]')).not.toHaveClass('sr-only')
  })

  it('has no axe violations', async () => {
    const view = render(
      <Sensitive revealLabel='Show artwork'>
        <img src='/a.png' alt='Cover' />
      </Sensitive>
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
