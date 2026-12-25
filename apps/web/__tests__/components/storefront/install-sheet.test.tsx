import { Menu02Icon, PlusSignSquareIcon } from '@hugeicons/core-free-icons'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { InstallSheet } from '@/components/storefront/install-sheet'
import { render } from '../../helpers/render'

const WORDS = {
  title: 'Put AltShelf on your Home Screen',
  lede: 'It opens like an app.',
  install: 'Install',
  notNow: 'Not now',
  close: 'Close'
}

const STEPS = [
  { icon: Menu02Icon, label: 'Tap Share' },
  { icon: PlusSignSquareIcon, label: 'Choose Add to Home Screen' },
  { icon: PlusSignSquareIcon, label: 'Tap Add' }
]

const onOpenChange = vi.fn<(open: boolean) => void>()
const onInstall = vi.fn<() => void>()

const show = (steps: typeof STEPS | undefined) =>
  render(<InstallSheet open onOpenChange={onOpenChange} words={WORDS} steps={steps} onInstall={onInstall} />)

beforeEach(() => stubScreen({ width: 390, height: 844 }))
afterEach(() => {
  onOpenChange.mockClear()
  onInstall.mockClear()
  vi.unstubAllGlobals()
})

describe('install-sheet', () => {
  it('has the icon, the title and the steps in their order, and no button that installs', async () => {
    show(STEPS)
    const sheet = await screen.findByRole('dialog', { name: WORDS.title })

    expect(sheet).toHaveAccessibleDescription(WORDS.lede)
    expect(sheet.querySelector('[data-slot="install-icon"]')).toHaveAttribute('src', '/icons/icon-192.png')
    const steps = within(within(sheet).getByRole('list')).getAllByRole('listitem')
    expect(steps.map((step) => step.textContent)).toEqual(['Tap Share', 'Choose Add to Home Screen', 'Tap Add'])
    expect(within(sheet).queryByRole('button', { name: 'Install' })).toBeNull()
  })

  it('has one button that installs where the browser does it, and no steps', async () => {
    show(undefined)
    const sheet = await screen.findByRole('dialog', { name: WORDS.title })
    expect(within(sheet).queryByRole('list')).toBeNull()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Install' }))

    expect(onInstall).toHaveBeenCalledOnce()
  })

  it.each(['Not now', 'Close'])('is closed by %s', async (name) => {
    show(STEPS)
    const sheet = await screen.findByRole('dialog', { name: WORDS.title })
    await userEvent.click(within(sheet).getByRole('button', { name }))

    await waitFor(() => expect(onOpenChange.mock.calls[0]?.[0]).toBe(false))
  })

  it.each([
    ['with steps', STEPS],
    ['with a button', undefined]
  ])('has no axe violations %s', async (_, steps) => {
    show(steps)
    const results = await axe(await screen.findByRole('dialog', { name: WORDS.title }))

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
