import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { PageMessage } from '@/components/storefront/page-message'
import { render } from '../../helpers/render'

/** What a page says when it is not the one a reader wanted. */
describe('page-message', () => {
  it('is the mark, the title as the page’s heading, a sentence and the ways on', () => {
    const view = render(
      <PageMessage title='Not here' body='It moved.'>
        <button type='button'>Go on</button>
      </PageMessage>
    )

    expect(view.container.querySelector('[data-slot="logo-mark"]')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('heading', { level: 1, name: 'Not here' })).toBeInTheDocument()
    expect(screen.getByText('It moved.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Go on' })).toBeInTheDocument()
  })

  it('has no empty line where the title says it all, and no axe violations', async () => {
    const view = render(<PageMessage title='Not here'>{null}</PageMessage>)

    expect(view.container.querySelector('[data-slot="page-message-body"]')).toBeNull()
    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
