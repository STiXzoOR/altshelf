import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '../../src/components/confirm-dialog'

/**
 * Only width queries are answered; see the note in `responsive-dialog.test.tsx` for why a permissive stub is
 * worse than none.
 */
function stubWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => {
    const clauses = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)]

    return {
      matches:
        clauses.length > 0 &&
        clauses.every(([, bound, value]) => (bound === 'min' ? width >= Number(value) : width <= Number(value))),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    }
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const ask = (onConfirm: () => void, onOpenChange = vi.fn()) =>
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title='Remove this source?'
      description='Its apps stop appearing on AltShelf.'
      confirmLabel='Remove'
      cancelLabel='Keep'
      destructive
      onConfirm={onConfirm}
    />
  )

describe.each([
  ['drawer', 375],
  ['dialog', 1024]
])('in the %s shell', (_shell, width) => {
  it('asks the question by name', () => {
    stubWidth(width)
    ask(vi.fn())

    expect(screen.getByRole('alertdialog', { name: 'Remove this source?' })).toBeInTheDocument()
  })

  it('offers both answers', () => {
    stubWidth(width)
    ask(vi.fn())

    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Keep' })).toBeInTheDocument()
  })

  it('confirms exactly once', async () => {
    stubWidth(width)
    const onConfirm = vi.fn()
    ask(onConfirm)

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('does not confirm when the answer is no', async () => {
    stubWidth(width)
    const onConfirm = vi.fn()
    ask(onConfirm)

    await userEvent.click(screen.getByRole('button', { name: 'Keep' }))

    expect(onConfirm).not.toHaveBeenCalled()
  })
})

describe('the description', () => {
  it('is omitted rather than rendered empty', () => {
    stubWidth(1024)
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title='Discard this draft?'
        confirmLabel='Discard'
        cancelLabel='Keep editing'
        onConfirm={vi.fn()}
      />
    )

    expect(screen.getByRole('alertdialog')).not.toHaveAccessibleDescription()
  })
})
