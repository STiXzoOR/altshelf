import type * as React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { render, renderOnServer } from '../../helpers/render'

/**
 * One quiet line under the ribbon (spec §9, rewritten 2026-09-07): the info glyph, one sentence in the callout role
 * and the secondary label, and a "Got it" control. It covers every label class the sentence explains, records them
 * all when dismissed, and shows nothing once they all have been.
 */
beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset['dismissed']
})
afterEach(() => vi.unstubAllGlobals())

const SENTENCE = 'Nobody has reviewed who publishes this source, and a reviewer labelled it Sensitive and Tweaked.'

function renderGate(
  notices: React.ComponentProps<typeof NoticeGate>['notices'] = ['unverified', 'nsfw', 'tweaked'],
  onDismiss = vi.fn()
) {
  return render(
    <NoticeGate notices={notices} dismissLabel='Got it' onDismiss={onDismiss}>
      {SENTENCE}
    </NoticeGate>
  )
}

describe('notice-gate', () => {
  it('is one row: the glyph at 16, the sentence at the callout role in the secondary colour, and Got it as words', async () => {
    const view = renderGate()

    const sentence = await screen.findByText(SENTENCE)
    expect(sentence).toHaveClass('text-callout', 'text-muted-foreground')
    expect(view.container.querySelector('[data-slot="notice-gate-icon"] svg')).toHaveAttribute('width', '16')
    const control = screen.getByRole('button', { name: 'Got it' })
    expect(control).toHaveTextContent('Got it')
    // No white card: the App Store's notices are a line, not a box (2026-09-07).
    const gate = view.container.querySelector('[data-slot="notice-gate"]')
    expect(gate).not.toHaveClass('bg-card', 'rounded-2xl', 'p-4')
  })

  it('shows while any class it covers is still undismissed', async () => {
    localStorage.setItem('notices', JSON.stringify(['nsfw', 'unverified']))

    renderGate()

    expect(await screen.findByText(SENTENCE)).toBeInTheDocument()
  })

  it('shows nothing at all once every class it covers has been dismissed', async () => {
    localStorage.setItem('notices', JSON.stringify(['tweaked', 'nsfw', 'unverified']))

    const view = renderGate()

    await waitFor(() => expect(view.container.ownerDocument.body.textContent).not.toContain('Nobody has reviewed'))
    expect(view.container.querySelector('[data-slot="notice-gate"]')).toBeNull()
  })

  it('treats a stored value it cannot read as nothing dismissed', async () => {
    // A reader whose storage was corrupted should see the line again, not a page that throws on mount.
    localStorage.setItem('notices', 'not json at all')

    renderGate()

    expect(await screen.findByText(SENTENCE)).toBeInTheDocument()
  })

  it('records every class the line covered when it is dismissed, so the next page does not ask again', async () => {
    const onDismiss = vi.fn()
    renderGate(['unverified', 'nsfw'], onDismiss)
    await screen.findByText(SENTENCE)

    await userEvent.click(screen.getByRole('button', { name: 'Got it' }))

    await waitFor(() => expect(JSON.parse(localStorage.getItem('notices') ?? '[]')).toEqual(['unverified', 'nsfw']))
    expect(onDismiss).toHaveBeenCalled()
    expect(screen.queryByText(SENTENCE)).toBeNull()
  })

  it('is in the page the server sends, so that nothing below it moves when the script comes', () => {
    expect(
      renderOnServer(
        <NoticeGate notices={['nsfw']} dismissLabel='Got it'>
          {SENTENCE}
        </NoticeGate>
      )
    ).toContain(SENTENCE)
  })

  it('is hidden before the script comes where every class it covers is in the document as dismissed', () => {
    const html = renderOnServer(
      <NoticeGate notices={['unverified', 'nsfw']} dismissLabel='Got it'>
        {SENTENCE}
      </NoticeGate>
    )

    expect(html).toContain('hidden')
    // Shown by each class that is not among them.
    for (const notice of ['unverified', 'nsfw']) {
      expect(html).toContain(`[html:not([data-dismissed~=${notice}])_&amp;]:block`)
    }
    expect(html).not.toContain('data-dismissed~=tweaked')
  })

  it('tells the document what has been dismissed, for the next page', async () => {
    renderGate(['nsfw'])
    await userEvent.click(await screen.findByRole('button', { name: 'Got it' }))

    expect(document.documentElement.dataset['dismissed']).toBe('nsfw')
  })

  it('keeps the focus in its place when the button goes, and takes no room there', async () => {
    renderGate(['nsfw'])
    await userEvent.click(await screen.findByRole('button', { name: 'Got it' }))

    const place = document.activeElement
    expect(place).toHaveAttribute('data-slot', 'notice-place')
    expect(place).toBeEmptyDOMElement()
    expect(place).toHaveClass('empty:absolute', 'outline-none')
  })

  it('keeps what an earlier page recorded', async () => {
    localStorage.setItem('notices', JSON.stringify(['jailbreak']))
    renderGate(['nsfw'])
    await screen.findByText(SENTENCE)

    await userEvent.click(screen.getByRole('button', { name: 'Got it' }))

    await waitFor(() => expect(JSON.parse(localStorage.getItem('notices') ?? '[]')).toEqual(['jailbreak', 'nsfw']))
  })

  it('has no axe violations', async () => {
    const view = renderGate()
    await screen.findByText(SENTENCE)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
