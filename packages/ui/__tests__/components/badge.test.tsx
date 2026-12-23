import { renderToStaticMarkup } from 'react-dom/server'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Badge } from '@altshelf/ui/components/badge'

describe('badge', () => {
  it('is a span that says which variant it is', () => {
    render(<Badge variant='secondary'>Official</Badge>)

    const badge = screen.getByText('Official')
    expect(badge.tagName).toBe('SPAN')
    expect(badge).toHaveAttribute('data-slot', 'badge')
    expect(badge).toHaveAttribute('data-variant', 'secondary')
  })

  it('becomes the link it is given, and keeps the classes of both', () => {
    render(
      <Badge className='h-7' render={<a href='/apps' className='mine' />}>
        Games
      </Badge>
    )

    const link = screen.getByRole('link', { name: 'Games' })
    expect(link).toHaveAttribute('href', '/apps')
    expect(link).toHaveAttribute('data-slot', 'badge')
    expect(link).toHaveClass('mine', 'h-7', 'rounded-3xl')
    expect(link).not.toHaveClass('h-5')
  })

  it('takes a slot of the caller’s', () => {
    render(<Badge data-slot='trust-badge'>Official</Badge>)

    expect(screen.getByText('Official')).toHaveAttribute('data-slot', 'trust-badge')
  })

  it('renders on the server', () => {
    expect(renderToStaticMarkup(<Badge>New</Badge>)).toContain('data-slot="badge"')
  })
})
