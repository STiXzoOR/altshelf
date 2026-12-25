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
  vi.useRealTimers()
  reload.mockClear()
  vi.unstubAllGlobals()
})

/** The offline page stands at the address that was asked for, so opening that address is a reload. */
describe('the way back from the offline page', () => {
  it('opens the page that was asked for once the network has been back for a second', () => {
    vi.useFakeTimers()
    render(<OfflineRetry label='Try again' />)
    fireEvent(window, new Event('online'))
    vi.advanceTimersByTime(999)
    expect(reload).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('stays where a network comes and goes, so it never takes the place of a link that was pressed', () => {
    vi.useFakeTimers()
    render(<OfflineRetry label='Try again' />)
    for (const name of ['online', 'offline', 'online', 'offline']) {
      fireEvent(window, new Event(name))
    }
    vi.advanceTimersByTime(5000)

    expect(reload).not.toHaveBeenCalled()
  })

  it('leaves the way to a link the reader has pressed, however slowly its page comes', () => {
    vi.useFakeTimers()
    render(
      <>
        <a href='#today'>
          <span>Go to Today</span>
        </a>
        <OfflineRetry label='Try again' />
      </>
    )
    fireEvent(window, new Event('online'))
    fireEvent.click(screen.getByText('Go to Today'))
    fireEvent(window, new Event('online'))
    vi.advanceTimersByTime(5000)

    expect(reload).not.toHaveBeenCalled()
  })

  it('opens it on a press too, because one lost connection brings no event', async () => {
    render(<OfflineRetry label='Try again' />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(reload).toHaveBeenCalledOnce()
  })

  it('listens no more once the page is gone', () => {
    vi.useFakeTimers()
    const view = render(<OfflineRetry label='Try again' />)
    fireEvent(window, new Event('online'))
    view.unmount()
    fireEvent(window, new Event('online'))
    vi.advanceTimersByTime(5000)

    expect(reload).not.toHaveBeenCalled()
  })
})
