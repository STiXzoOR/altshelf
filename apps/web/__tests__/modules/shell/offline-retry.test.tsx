import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OfflineRetry } from '@/modules/shell/offline-retry'
import { render } from '../../helpers/render'

const reload = vi.fn()

beforeEach(() => {
  vi.stubGlobal('location', { ...window.location, reload })
})

afterEach(() => {
  reload.mockClear()
  vi.unstubAllGlobals()
})

/** The offline page stands at the address that was asked for, so opening that address is a reload. */
describe('the way back from the offline page', () => {
  it('opens the page that was asked for as soon as the network is back', () => {
    render(<OfflineRetry label='Try again' />)
    expect(reload).not.toHaveBeenCalled()

    fireEvent(window, new Event('online'))
    expect(reload).toHaveBeenCalledOnce()
  })

  it('opens it on a press too, because one lost connection brings no event', async () => {
    render(<OfflineRetry label='Try again' />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(reload).toHaveBeenCalledOnce()
  })

  it('listens no more once the page is gone', () => {
    render(<OfflineRetry label='Try again' />).unmount()
    fireEvent(window, new Event('online'))

    expect(reload).not.toHaveBeenCalled()
  })
})
