import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Wordmark } from '@altshelf/ui/brand/wordmark'
import { WORDMARK } from '@altshelf/ui/brand/wordmark-path'

it('draws the word as one outline, in the colour of the words around it', () => {
  const svg = render(<Wordmark />).container.querySelector('[data-slot="brand-wordmark"]')
  const paths = svg?.querySelectorAll('path') ?? []

  expect(svg).toHaveAttribute('viewBox', WORDMARK.viewBox)
  expect(paths).toHaveLength(1)
  expect(paths[0]).toHaveAttribute('d', WORDMARK.d)
  expect(paths[0]).toHaveClass('fill-current')
})

it('is named AltShelf, because an outline has no letters to read', () => {
  render(<Wordmark />)

  expect(screen.getByRole('img', { name: 'AltShelf' })).toBeInTheDocument()
})

it('takes another name', () => {
  render(<Wordmark title='AltShelf, large' />)

  expect(screen.getByRole('img', { name: 'AltShelf, large' })).toBeInTheDocument()
})

it('takes its height from the caller, and its width from the outline', () => {
  render(<Wordmark className='h-10' />)
  const svg = screen.getByRole('img')

  expect(svg).toHaveClass('h-10', 'w-auto')
  expect(svg).not.toHaveClass('h-5')
})
