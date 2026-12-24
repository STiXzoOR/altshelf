import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import StorefrontError from '@/app/[locale]/[store]/(hub)/sources/[slug]/error'
import HubError from '@/app/[locale]/[store]/error'
import { render } from '../helpers/render'

/** What a reader sees when a page cannot be read: the mark, one plain sentence and a way to try again. */
describe('the error boundaries', () => {
  it.each([
    ['the hub', HubError],
    ['a storefront', StorefrontError]
  ])('%s shows the mark and one sentence, which is the page’s heading', (_name, Boundary) => {
    const view = render(<Boundary reset={vi.fn<() => void>()} />)

    expect(view.container.querySelector('[data-slot="logo-mark"]')).not.toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: /is not available$/ })).toBeInTheDocument()
    expect(view.container.querySelector('p')).toBeNull()
  })

  it('lets a reader try the hub again, without saying why it failed', async () => {
    const reset = vi.fn<() => void>()
    render(<HubError reset={reset} />)

    expect(screen.getByText('This page is not available')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reset).toHaveBeenCalledOnce()
  })

  it('lets a reader try a storefront again, in the same words', async () => {
    const reset = vi.fn<() => void>()
    render(<StorefrontError reset={reset} />)

    expect(screen.getByText('This storefront is not available')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reset).toHaveBeenCalledOnce()
  })

  it('has no axe violations', async () => {
    const view = render(<HubError reset={vi.fn<() => void>()} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
