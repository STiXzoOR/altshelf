import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { StorePicker, StorePickerButton } from '@/components/storefront/store-picker'
import { STORE_FILTERS } from '@/modules/shell/preferences'
import { storeOptions } from '@/modules/shell/store-options'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

const refresh = vi.fn<() => void>()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))

/** The store switcher as a phone has it (redesign §7.2): the same stores in the same words, each with its one line. */
const WORDS = {
  all: 'every store',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore',
  feather: 'Feather',
  livecontainer: 'LiveContainer'
}

const LINES = {
  all: 'Asks each time.',
  pal: 'Adds the source to PAL.',
  classic: 'Adds the source to Classic.',
  sidestore: 'Adds the source to SideStore.',
  feather: 'Sends the app to Feather.',
  livecontainer: 'Sends the app to LiveContainer.'
}

const OPTIONS = storeOptions(WORDS)

async function openPicker() {
  const user = userEvent.setup()
  render(
    <StorePicker
      trigger={<StorePickerButton label='Store' connective='for' store='every store' />}
      title='Get opens'
      options={OPTIONS}
      lines={LINES}
      note='Choosing a store lists only what it can install.'
    />
  )
  await user.click(screen.getByRole('button', { name: /every store/ }))
  return { user, sheet: await screen.findByRole('dialog', { name: 'Get opens' }) }
}

const chosen = () => screen.getAllByRole('radio').filter((radio) => radio.getAttribute('aria-checked') === 'true')

beforeEach(() => {
  refresh.mockClear()
  document.cookie = 'altshelf-store=; path=/; max-age=0'
  stubMatchMediaAtWidth(390)
})
afterEach(() => vi.unstubAllGlobals())

describe('store-picker', () => {
  it('lists the same stores as the switcher, in its words and order, each with its line, the chosen one checked', async () => {
    const opened = await openPicker()
    const radios = within(within(opened.sheet).getByRole('radiogroup', { name: 'Get opens' })).getAllByRole('radio')

    expect(OPTIONS.map((option) => option.value)).toEqual(STORE_FILTERS)
    expect(radios).toHaveLength(STORE_FILTERS.length)
    for (const [index, option] of OPTIONS.entries()) {
      expect(radios[index]).toHaveAccessibleName(option.label)
      expect(radios[index]).toHaveAccessibleDescription(LINES[option.value])
    }
    expect(radios[0]).toHaveAccessibleName('every store')
    expect(chosen()).toEqual([radios[0]])
    expect(within(opened.sheet).getByText('Choosing a store lists only what it can install.')).toBeInTheDocument()
  })

  it('choosing a store writes the cookie, asks for the page again and closes', async () => {
    const opened = await openPicker()

    // The whole row takes the press, not the circle alone.
    await opened.user.click(within(opened.sheet).getByText('Adds the source to SideStore.'))

    expect(document.cookie).toContain('altshelf-store=sidestore')
    expect(refresh).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('moves the choice with the arrows and makes it with Space, so a keyboard reader can pass a store by', async () => {
    const opened = await openPicker()
    screen.getByRole('radio', { name: 'every store' }).focus()

    await opened.user.keyboard('{ArrowDown}{ArrowDown}')
    expect(screen.getByRole('radio', { name: 'Classic' })).toHaveFocus()
    expect(document.cookie).not.toContain('altshelf-store')
    expect(refresh).not.toHaveBeenCalled()

    await opened.user.keyboard(' ')
    expect(document.cookie).toContain('altshelf-store=classic')
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('forgets a choice that was moved to and not made', async () => {
    const opened = await openPicker()
    screen.getByRole('radio', { name: 'every store' }).focus()
    await opened.user.keyboard('{ArrowDown}{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await opened.user.click(screen.getByRole('button', { name: /every store/ }))
    await screen.findByRole('dialog', { name: 'Get opens' })

    expect(chosen()).toEqual([screen.getByRole('radio', { name: 'every store' })])
  })

  it('closes on the store that is already chosen, and asks for nothing', async () => {
    const opened = await openPicker()

    await opened.user.click(within(opened.sheet).getByText('every store'))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(refresh).not.toHaveBeenCalled()
  })

  it('is a drawer', async () => {
    const opened = await openPicker()

    expect(opened.sheet).toHaveAttribute('data-slot', 'drawer-popup')
  })

  it('has no axe violations', async () => {
    await openPicker()
    const results = await axe(document.body)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the picker’s button', () => {
  it('is a pill of glass that reads "for every store", 36px drawn and 44 to a finger', () => {
    render(<StorePickerButton label='Store' connective='for' store='every store' />)
    const button = screen.getByRole('button', { name: 'Store: for every store' })

    expect(button).toHaveClass('h-9', 'rounded-full', 'material-glass', 'text-foreground', 'focus-visible:ring-3')
    expect(button).toHaveClass('after:absolute', 'after:-inset-y-1')
    expect(screen.getByText('every store')).toHaveClass('font-semibold')
  })

  it('is a plain fill inside a sheet, which is where glass would be on glass', () => {
    render(<StorePickerButton label='Store' store='PAL' tone='plain' />)
    const button = screen.getByRole('button', { name: 'Store: PAL' })

    expect(button).toHaveClass('bg-muted', 'min-h-11')
    expect(button.className).not.toMatch(/material-/)
  })
})
