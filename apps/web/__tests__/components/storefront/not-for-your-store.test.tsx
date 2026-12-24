import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { NotForYourStore } from '@/components/storefront/not-for-your-store'
import { storeNamedIn } from '@/modules/shell/store-cookie'
import { render } from '../../helpers/render'
import { chooseStore } from '../../helpers/store'

const refresh = vi.fn<() => void>()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))
vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const PAL = { id: 'pal', name: 'AltStore PAL', switchLabel: 'Switch to AltStore PAL' } as const
const CLASSIC = { id: 'classic', name: 'AltStore Classic', switchLabel: 'Switch to AltStore Classic' } as const

beforeEach(() => {
  chooseStore('sidestore')
  refresh.mockClear()
})

describe('not for your store', () => {
  it('says so, and switches to the one store that can with one press', async () => {
    render(<NotForYourStore line='Not available on SideStore' stores={[PAL]} />)

    expect(screen.getByText('Not available on SideStore')).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Switch to AltStore PAL' })
    expect(button).toHaveTextContent('Switch to AltStore PAL')
    await userEvent.click(button)

    expect(storeNamedIn(document.cookie)).toBe('pal')
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('has a press for each where there are more, by its name alone, and says the whole of it to a listener', () => {
    render(<NotForYourStore line='Not available on SideStore' stores={[PAL, CLASSIC]} />)
    const buttons = screen.getAllByRole('button')

    expect(buttons.map((button) => button.textContent)).toEqual(['AltStore PAL', 'AltStore Classic'])
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([PAL.switchLabel, CLASSIC.switchLabel])
  })

  it('is its line alone where no store can', () => {
    render(<NotForYourStore line='No store can install it' stores={[]} />)

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<NotForYourStore line='Not available on SideStore' stores={[PAL, CLASSIC]} />)

    expect((await axe(view.container)).violations).toEqual([])
  })
})
