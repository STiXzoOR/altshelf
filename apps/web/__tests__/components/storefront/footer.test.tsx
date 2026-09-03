import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Footer } from '@/components/storefront/footer'
import { render } from '../../helpers/render'

/** The desktop footer. Phones get the settings sheet instead, so it is hidden below `lg`. */

describe('footer', () => {
  it('is a contentinfo landmark carrying the note it was given', () => {
    render(<Footer note='AltStore PAL installs notarized apps in the EU.' />)

    expect(screen.getByRole('contentinfo')).toHaveTextContent('AltStore PAL installs notarized apps in the EU.')
  })

  it('renders no link when the source published no website', () => {
    render(<Footer note='A note.' />)

    expect(screen.queryByRole('link')).toBeNull()
  })

  it('renders one when it did, and opens it safely', () => {
    render(<Footer note='A note.' linkHref='https://example.invalid' linkLabel='GitHub' />)

    const link = screen.getByRole('link', { name: 'GitHub' })

    expect(link).toHaveAttribute('href', 'https://example.invalid')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('has no axe violations', async () => {
    const view = render(<Footer note='A note.' linkHref='https://example.invalid' linkLabel='GitHub' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
