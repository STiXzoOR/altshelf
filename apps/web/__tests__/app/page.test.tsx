import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import Page from '@/app/[locale]/(hub)/page'

it('renders the shelf name and one Get button', () => {
  render(<Page />)
  expect(screen.getByRole('heading', { level: 1, name: 'AltShelf' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Get' })).toBeInTheDocument()
})
