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

  it('has a trust, a label and a warning variant on the token pair, at eleven pixels bold', () => {
    render(
      <>
        <Badge variant='trust'>Official</Badge>
        <Badge variant='label'>Beta</Badge>
        <Badge variant='warning'>Mature</Badge>
      </>
    )

    for (const word of ['Official', 'Beta', 'Mature']) {
      expect(screen.getByText(word)).toHaveClass('text-subhead', 'font-bold', 'rounded-full')
      expect(screen.getByText(word)).not.toHaveClass('text-xs', 'font-medium')
    }
    expect(screen.getByText('Official')).toHaveClass('bg-primary/12', 'text-primary', 'dark:bg-primary/17')
    expect(screen.getByText('Beta')).toHaveClass('bg-muted', 'text-muted-foreground')
    expect(screen.getByText('Mature')).toHaveClass('bg-warning-tint', 'text-warning')
  })

  it('renders on the server', () => {
    expect(renderToStaticMarkup(<Badge>New</Badge>)).toContain('data-slot="badge"')
  })
})
