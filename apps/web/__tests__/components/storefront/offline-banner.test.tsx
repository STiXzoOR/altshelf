import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { OfflineBanner } from '@/components/storefront/offline-banner'
import { render } from '../../helpers/render'

const MESSAGE = 'You’re offline. Showing what you saw last.'

const connect = (online: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('offline-banner', () => {
  it('says so in a status region while offline, and renders nothing online', () => {
    render(<OfflineBanner message={MESSAGE} />)
    // The region itself is always there: a screen reader announces what arrives in one, and not one that arrives.
    const status = screen.getByRole('status')
    expect(status).toBeEmptyDOMElement()

    connect(false)
    expect(screen.getByRole('status')).toBe(status)
    expect(status).toHaveTextContent(MESSAGE)
    // Politely: `alert` would interrupt.
    expect(screen.queryByRole('alert')).toBeNull()

    connect(true)
    expect(status).toBeEmptyDOMElement()
  })

  it('is a capsule of thick glass, which words read on over any page', () => {
    const view = render(<OfflineBanner message={MESSAGE} />)
    connect(false)

    expect(view.container.querySelector('[data-slot="offline-banner-capsule"]')).toHaveClass(
      'material-glass-thick',
      'rounded-full'
    )
  })

  it('has no axe violations', async () => {
    const view = render(<OfflineBanner message={MESSAGE} />)
    connect(false)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
