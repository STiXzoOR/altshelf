import type * as React from 'react'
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
  useRouter: () => ({ refresh, prefetch: () => {} })
}))

/** The store switcher as a phone has it (redesign §7.2): the same stores in the same words, each with its one line. */
const WORDS = {
  all: 'Every store',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore',
  feather: 'Feather',
  livecontainer: 'LiveContainer'
}

/** A row has the room for the whole of it. */
const NAMES = { ...WORDS, pal: 'AltStore PAL', classic: 'AltStore Classic' }

const LINES = {
  all: 'Asks each time.',
  pal: 'Adds the source to PAL.',
  classic: 'Adds the source to Classic.',
  sidestore: 'Adds the source to SideStore.',
  feather: 'Sends the app to Feather.',
  livecontainer: 'Sends the app to LiveContainer.'
}

const OPTIONS = storeOptions(WORDS)

async function openPicker(more?: React.ReactNode, help?: React.ComponentProps<typeof StorePicker>['help']) {
  const user = userEvent.setup()
  render(
    <StorePicker
      trigger={<StorePickerButton label='Store' option={OPTIONS[0]!} />}
      title='Get opens'
      closeLabel='Close'
      options={OPTIONS}
      names={NAMES}
      lines={LINES}
      note='Choosing a store lists only what it can install.'
      help={help}
    >
      {more}
    </StorePicker>
  )
  await user.click(screen.getByRole('button', { name: /Every store/ }))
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
  it('lists the same stores as the switcher in its order, each by its full name with its line, the chosen one checked', async () => {
    const opened = await openPicker()
    const radios = within(within(opened.sheet).getByRole('radiogroup', { name: 'Get opens' })).getAllByRole('radio')

    expect(OPTIONS.map((option) => option.value)).toEqual(STORE_FILTERS)
    expect(radios).toHaveLength(STORE_FILTERS.length)
    for (const [index, option] of OPTIONS.entries()) {
      expect(radios[index]).toHaveAccessibleName(NAMES[option.value])
      expect(radios[index]).toHaveClass('size-5.5')
      expect(radios[index]).toHaveAccessibleDescription(LINES[option.value])
    }
    expect(radios[0]).toHaveAccessibleName('Every store')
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
    screen.getByRole('radio', { name: 'Every store' }).focus()

    await opened.user.keyboard('{ArrowDown}{ArrowDown}')
    expect(screen.getByRole('radio', { name: 'AltStore Classic' })).toHaveFocus()
    expect(document.cookie).not.toContain('altshelf-store')
    expect(refresh).not.toHaveBeenCalled()

    await opened.user.keyboard(' ')
    expect(document.cookie).toContain('altshelf-store=classic')
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('takes Enter as it takes Space', async () => {
    const opened = await openPicker()
    screen.getByRole('radio', { name: 'Every store' }).focus()

    await opened.user.keyboard('{ArrowDown}{Enter}')

    expect(document.cookie).toContain('altshelf-store=pal')
    expect(refresh).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('shows each store’s icon at 36px, the site’s own mark for every store', async () => {
    const opened = await openPicker()
    const rows = [...opened.sheet.querySelectorAll('[data-slot="store-picker-option"]')]
    const icons = rows.map((row) => row.querySelector<HTMLElement>('[data-slot="store-icon"]'))

    expect(icons.map((icon) => icon?.style.width)).toEqual(STORE_FILTERS.map(() => '36px'))
    expect(icons.map((icon) => icon?.querySelector('[data-slot="logo-mark"]') !== null)).toEqual([
      true,
      ...STORE_FILTERS.slice(1).map(() => false)
    ])
  })

  it('has a Close, and puts what the caller adds under the stores', async () => {
    const opened = await openPicker(<button type='button'>Settings</button>)
    const more = within(opened.sheet).getByRole('button', { name: 'Settings' })

    expect(
      within(opened.sheet).getByRole('radiogroup').compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    await opened.user.click(within(opened.sheet).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('ends with a line that leads to the guide, and closes behind it', async () => {
    const opened = await openPicker(<button type='button'>Settings</button>, {
      lead: 'New to this?',
      label: 'How installing works',
      href: '/guide'
    })
    const sheet = within(opened.sheet)
    const link = sheet.getByRole('link', { name: 'How installing works' })

    expect(link).toHaveAttribute('href', '/guide')
    expect(link).toHaveClass('min-h-11')
    expect(link.parentElement).toHaveTextContent('New to this? How installing works')
    expect(
      sheet.getByRole('button', { name: 'Settings' }).compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()

    // jsdom goes nowhere, and says so out loud.
    link.addEventListener('click', (event) => event.preventDefault())
    await opened.user.click(link)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('forgets a choice that was moved to and not made', async () => {
    const opened = await openPicker()
    screen.getByRole('radio', { name: 'Every store' }).focus()
    await opened.user.keyboard('{ArrowDown}{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await opened.user.click(screen.getByRole('button', { name: /Every store/ }))
    await screen.findByRole('dialog', { name: 'Get opens' })

    expect(chosen()).toEqual([screen.getByRole('radio', { name: 'Every store' })])
  })

  it('closes on the store that is already chosen, and asks for nothing', async () => {
    const opened = await openPicker()

    await opened.user.click(within(opened.sheet).getByText('Every store'))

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
  it('is a pill of glass with the store’s icon and name, 36px drawn and 44 to a finger', () => {
    const view = render(<StorePickerButton label='Store' option={OPTIONS[0]!} />)
    const button = screen.getByRole('button', { name: 'Store: Every store' })

    expect(button).toHaveClass(
      'h-9',
      'rounded-full',
      'material-glass',
      'text-foreground',
      'focus-visible:ring-2',
      'focus-visible:ring-ring'
    )
    expect(button).toHaveClass('after:absolute', 'after:-inset-y-1')
    expect(view.container.querySelector<HTMLElement>('[data-slot="store-icon"]')?.style.width).toBe('24px')
  })

  it('gives up its name where the title leaves no room, and keeps it for a reader who listens', () => {
    render(<StorePickerButton label='Store' option={OPTIONS[1]!} />)

    expect(screen.getByText('PAL')).toHaveClass('@max-[10.25rem]/accessory:hidden')
    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Store: PAL')
  })

  it('is a plain fill inside a sheet, which is where glass would be on glass', () => {
    render(<StorePickerButton label='Store' option={OPTIONS[1]!} tone='plain' />)
    const button = screen.getByRole('button', { name: 'Store: PAL' })

    expect(button).toHaveClass('bg-muted', 'min-h-11')
    expect(button.className).not.toMatch(/material-/)
  })
})
