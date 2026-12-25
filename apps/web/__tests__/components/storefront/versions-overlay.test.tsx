import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { VersionsOverlay } from '@/components/storefront/versions-overlay'
import { render } from '../../helpers/render'

/** The history as a dialog: named, described, and scrolling inside itself. */

beforeEach(() => stubScreen({ width: 1440, height: 900 }))
afterEach(() => vi.unstubAllGlobals())

const onOpenChange = vi.fn<(open: boolean) => void>()
const show = () =>
  render(
    <VersionsOverlay
      open
      onOpenChange={onOpenChange}
      title='Version History'
      description='Delta · STiX Apps'
      closeLabel='Close'
      opener={() => null}
    >
      <p>Version 1.7.1</p>
    </VersionsOverlay>
  )

describe('versions-overlay', () => {
  it('is a dialog named by its title, that says whose history it is', async () => {
    show()

    const dialog = await screen.findByRole('dialog', { name: 'Version History' })
    expect(dialog).toHaveAccessibleDescription('Delta · STiX Apps')
    expect(dialog).toHaveTextContent('Version 1.7.1')
  })

  it('scrolls its list inside it, where a keyboard reaches', async () => {
    show()

    const list = await screen.findByRole('group', { name: 'Version History' })
    expect(list).toHaveClass('overflow-y-auto', 'overscroll-contain')
    expect(list).toHaveAttribute('tabindex', '0')
    expect(list).toHaveClass('focus-visible:ring-2', 'focus-visible:ring-ring', 'focus-visible:ring-inset')
  })

  it('asks to close on Escape', async () => {
    show()
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')

    expect(onOpenChange.mock.lastCall?.[0]).toBe(false)
  })

  it('has no axe violations', async () => {
    show()

    const results = await axe(await screen.findByRole('dialog'))
    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
