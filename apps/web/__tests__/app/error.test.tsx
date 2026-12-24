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
    const view = render(<Boundary retry={vi.fn<() => void>()} />)

    expect(view.container.querySelector('[data-slot="logo-mark"]')).not.toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: /is not available$/ })).toBeInTheDocument()
    expect(view.container.querySelector('p')).toBeNull()
  })

  // `reset` draws the same failed answer again; only `retry` asks the server.
  it.each([
    ['the hub', HubError, 'This page is not available'],
    ['a storefront', StorefrontError, 'This storefront is not available']
  ])('%s asks the server again, without saying why it failed', async (_name, Boundary, title) => {
    const retry = vi.fn<() => void>()
    render(<Boundary retry={retry} />)

    expect(screen.getByText(title)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(retry).toHaveBeenCalledOnce()
  })

  it.each([
    ['the hub', HubError],
    ['a storefront', StorefrontError]
  ])('%s is the page’s main part, is read out when it comes, and leads home', (_name, Boundary) => {
    render(<Boundary retry={vi.fn<() => void>()} />)
    const main = screen.getByRole('main')

    // "Skip to content" goes there.
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toContainElement(screen.getByRole('alert'))
    expect(screen.getByRole('alert')).toContainElement(screen.getByRole('heading', { level: 1 }))
    expect(screen.getByRole('link', { name: 'Go to Today' })).toHaveAttribute('href', '/')
  })

  it('has no axe violations', async () => {
    const view = render(<HubError retry={vi.fn<() => void>()} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
