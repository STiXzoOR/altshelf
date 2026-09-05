import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { render } from '../../helpers/render'

/** Shows a notice once per label class, and never again once it has been dismissed. */

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

function renderGate(onDismiss = vi.fn()) {
  return render(
    <NoticeGate notice='nsfw' onDismiss={onDismiss}>
      <p>This source carries adult content.</p>
    </NoticeGate>
  )
}

describe('notice-gate', () => {
  it('shows the notice when nothing has been dismissed', async () => {
    renderGate()

    expect(await screen.findByText('This source carries adult content.')).toBeInTheDocument()
  })

  it('leads with a glyph, as the App Store’s own notices under a product hero do', async () => {
    const view = render(
      <NoticeGate notice='tweaked'>
        <p>This source is labelled Tweaked.</p>
      </NoticeGate>
    )

    expect(await screen.findByText('This source is labelled Tweaked.')).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="notice-gate-icon"] svg')).not.toBeNull()
  })

  it('shows nothing at all once that class has been dismissed', async () => {
    localStorage.setItem('notices', JSON.stringify(['nsfw']))

    const view = renderGate()

    await waitFor(() => expect(view.container.ownerDocument.body.textContent).not.toContain('adult content'))
  })

  it('still shows a notice of a class that has not been dismissed', async () => {
    localStorage.setItem('notices', JSON.stringify(['tweaked']))

    renderGate()

    expect(await screen.findByText('This source carries adult content.')).toBeInTheDocument()
  })

  it('treats a stored value it cannot read as nothing dismissed', async () => {
    // A reader whose storage was corrupted should see the notice again, not a page that throws on mount.
    localStorage.setItem('notices', 'not json at all')

    renderGate()

    expect(await screen.findByText('This source carries adult content.')).toBeInTheDocument()
  })

  it('records the dismissal so the next page does not ask again', async () => {
    const onDismiss = vi.fn()

    renderGate(onDismiss)
    await screen.findByText('This source carries adult content.')

    const dismiss = screen.getByRole('button', { name: /dismiss/i })
    dismiss.click()

    await waitFor(() => expect(JSON.parse(localStorage.getItem('notices') ?? '[]')).toContain('nsfw'))
    expect(onDismiss).toHaveBeenCalled()
  })
})
