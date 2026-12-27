import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { StoreMenu } from '@/components/storefront/store-menu'
import { render } from '../../helpers/render'

/** Counts who asks for the menu, and can refuse it as a lost network does. */
const menu = vi.hoisted(() => ({ asked: 0, isLost: false }))

vi.mock('@/components/storefront/load-store-menu', async () => {
  const actual = await vi.importActual<typeof import('@/components/storefront/store-menu-panel')>(
    '@/components/storefront/store-menu-panel'
  )

  return {
    loadStoreMenu: () => {
      menu.asked += 1
      return menu.isLost ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve(actual.StoreMenuPanel)
    }
  }
})

const sayFailed = vi.hoisted(() => vi.fn<(words: string) => Promise<void>>())

vi.mock('@/lib/say-failed', () => ({ sayFailed }))

const switcher = (
  <StoreMenu
    label='Store'
    connective='for'
    failed='Couldn’t load this.'
    options={[
      { value: 'all', label: 'Every store', inPhrase: 'every store' },
      { value: 'pal', label: 'AltStore PAL' }
    ]}
  />
)
const trigger = () => screen.getByRole('button', { name: /every store/ })
/** Longer than a page takes to be idle, where the browser says nothing about it. */
const idle = () => act(() => new Promise((resolve) => setTimeout(resolve, 1200)))

beforeEach(() => {
  menu.asked = 0
  menu.isLost = false
  sayFailed.mockReset()
  sayFailed.mockResolvedValue()
})

it('is not sent to a phone, whose sidebar is in the page and not drawn', async () => {
  render(<div style={{ display: 'none' }}>{switcher}</div>)
  await idle()

  expect(menu.asked).toBe(0)
})

it('comes once the page is idle, and a reader who is at the button stays at it', async () => {
  render(switcher)
  expect(menu.asked).toBe(0)
  trigger().focus()
  const first = trigger()
  await idle()

  expect(menu.asked).toBe(1)
  expect(trigger()).not.toBe(first)
  expect(trigger()).toHaveFocus()
  expect(screen.queryByRole('menu')).toBeNull()
})

it('opens for a press that came before it', async () => {
  render(switcher)
  await userEvent.click(trigger())

  expect(menu.asked).toBe(1)
  expect(await screen.findByRole('menuitemradio', { name: 'Every store' })).toHaveAttribute('aria-checked', 'true')
})

it('says that it is a menu, and a closed one, before it has come', () => {
  render(switcher)

  expect(trigger()).toHaveAttribute('aria-haspopup', 'menu')
  expect(trigger()).toHaveAttribute('aria-expanded', 'false')
})

it('says so when it cannot be had, and the next press asks again', async () => {
  menu.isLost = true
  render(switcher)
  await userEvent.click(trigger())
  await waitFor(() => expect(sayFailed).toHaveBeenCalledWith('Couldn’t load this.'))

  menu.isLost = false
  await userEvent.click(trigger())
  expect(await screen.findByRole('menu')).toBeInTheDocument()
})
