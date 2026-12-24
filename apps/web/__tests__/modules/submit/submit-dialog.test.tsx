import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UrlUpdateEvent } from 'nuqs/adapters/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { SubmitResult } from '@/modules/submit/result'
import type { SubmitInput } from '@/modules/submit/schema'
import { SubmitDialog } from '@/modules/submit/submit-dialog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * Submitting a source is a dialog on the directory (spec §20.8, 2026-09-07): open when the address carries
 * `submit=true`, a centred dialog from `sm` and a sheet on a phone, the form inside it and its outcomes too.
 */
const action = vi.fn<(input: SubmitInput) => Promise<SubmitResult>>()
const user = userEvent.setup()

interface DialogOptions {
  searchParams?: string
  onUrlUpdate?: (event: UrlUpdateEvent) => void
}

const dialog = (options: DialogOptions = {}) =>
  render(<SubmitDialog action={action} />, { pathname: '/sources', ...options })

beforeEach(() => {
  sessionStorage.clear()
  stubMatchMediaAtWidth(1280)
  action.mockReset()
  action.mockResolvedValue({ ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/1' })
})

describe('the submit dialog', () => {
  it('stays closed until the address says submit=true', () => {
    dialog()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens on the address, with the title, the lede and the form inside', async () => {
    dialog({ searchParams: 'submit=true' })

    const box = await screen.findByRole('dialog', { name: 'Submit a source' })
    expect(within(box).getByText(/Know a source AltShelf does not list/)).toBeInTheDocument()
    expect(within(box).getByLabelText('Source URL')).toBeInTheDocument()
  })

  it('takes submit out of the address when it closes, as a pushed entry, so back reopens nothing', async () => {
    const updates: UrlUpdateEvent[] = []
    dialog({ searchParams: 'submit=true', onUrlUpdate: (event) => updates.push(event) })
    await screen.findByRole('dialog')

    await user.keyboard('{Escape}')

    await waitFor(() => expect(updates.length).toBeGreaterThan(0))
    expect(updates.at(-1)?.searchParams.get('submit')).toBeNull()
    expect(updates.at(-1)?.options.history).toBe('push')
  })

  it('is a centred dialog from sm and a sheet on a phone', async () => {
    const desktop = dialog({ searchParams: 'submit=true' })
    await screen.findByRole('dialog')
    expect(document.querySelector('[data-slot="dialog-content"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="drawer-content"]')).toBeNull()
    desktop.unmount()

    stubMatchMediaAtWidth(375)
    dialog({ searchParams: 'submit=true' })
    await screen.findByRole('dialog')
    expect(document.querySelector('[data-slot="drawer-content"]')).not.toBeNull()
  })

  it('keeps the outcome inside the dialog: a submission’s thanks appear where the form was', async () => {
    dialog({ searchParams: 'submit=true' })
    const box = await screen.findByRole('dialog')

    await user.type(within(box).getByLabelText('Source URL'), 'https://example.com/source.json')
    await user.click(within(box).getByRole('radio', { name: /I publish it/i }))
    await user.click(within(box).getByRole('button', { name: 'Submit' }))

    expect(await within(box).findByRole('link', { name: /Follow the review/i })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    dialog({ searchParams: 'submit=true' })
    await screen.findByRole('dialog')

    expect((await axe(document.body)).violations.map((violation) => violation.id)).toEqual([])
  })
})
