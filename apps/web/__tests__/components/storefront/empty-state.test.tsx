import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { EmptyState } from '@/components/storefront/empty-state'
import { render } from '../../helpers/render'

/** What a list says when it has nothing in it. */

describe('empty-state', () => {
  it("says what is empty and what to do about it, in the caller's words", () => {
    render(<EmptyState title='No apps here' body='This source has not published any apps yet.' />)

    expect(screen.getByText('No apps here')).toBeInTheDocument()
    expect(screen.getByText('This source has not published any apps yet.')).toBeInTheDocument()
  })

  it('renders an action only when there is one to offer', () => {
    render(<EmptyState title='No apps here' body='Try another store.' />)

    expect(screen.queryByRole('link')).toBeNull()
  })

  it('offers one when given', () => {
    render(
      <EmptyState title='Nothing matched' body='Try another word.' actionHref='/apps' actionLabel='Browse everything' />
    )

    expect(screen.getByRole('link', { name: 'Browse everything' })).toHaveAttribute('href', '/apps')
  })

  it('has no axe violations', async () => {
    const view = render(<EmptyState title='No apps here' body='Nothing yet.' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
