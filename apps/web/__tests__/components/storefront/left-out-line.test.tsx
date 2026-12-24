import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { LeftOutLine } from '@/components/storefront/left-out-line'
import { storeFromCookies } from '@/modules/shell/store-cookie'
import { render } from '../../helpers/render'
import { chooseStore } from '../../helpers/store'

const refresh = vi.fn<() => void>()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))

const EVERY = { id: 'all', name: 'Every store', switchLabel: 'Show every store' } as const
const PAL = { id: 'pal', name: 'AltStore PAL', switchLabel: 'Switch to AltStore PAL' } as const

const props = { line: 'AltShelf can’t tell which store installs 851 more', stores: [EVERY] }

beforeEach(() => {
  chooseStore('sidestore')
  refresh.mockClear()
})

describe('left-out-line', () => {
  it('says what a list left out, and switches to every store with one press', async () => {
    render(<LeftOutLine {...props} />)

    expect(screen.getByText(props.line)).toBeInTheDocument()
    expect(screen.getByRole('button')).toHaveTextContent('Show every store')
    await userEvent.click(screen.getByRole('button', { name: 'Show every store' }))

    expect(storeFromCookies(document.cookie)).toBe('all')
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('has a press for each store where there are more, by its name alone', async () => {
    render(<LeftOutLine line='2 more are for other stores' stores={[PAL, EVERY]} />)

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['AltStore PAL', 'Every store'])
    await userEvent.click(screen.getByRole('button', { name: 'Switch to AltStore PAL' }))
    expect(storeFromCookies(document.cookie)).toBe('pal')
  })

  it('has no axe violations', async () => {
    const view = render(<LeftOutLine {...props} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
