import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { SearchField } from '@/components/storefront/search-field'
import { render } from '../../helpers/render'

/** The one control on a page of two hundred rows that decides which of them a reader sees. */

describe('search-field', () => {
  it('is a labelled search input, not a text box a reader has to guess at', () => {
    render(<SearchField label='Search apps' onSearch={vi.fn()} />)

    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toBeInTheDocument()
  })

  it('shows a placeholder only when given one, because a placeholder is not a label', () => {
    render(<SearchField label='Search apps' placeholder='Delta, Clip…' onSearch={vi.fn()} />)

    expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', 'Delta, Clip…')
  })

  it('reports what was typed once the typing stops, and not once per keystroke', async () => {
    // Five characters would otherwise be five filter passes over every row on the page.
    const onSearch = vi.fn()

    render(<SearchField label='Search apps' delayMs={20} onSearch={onSearch} />)
    await userEvent.type(screen.getByRole('searchbox'), 'delta')

    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('delta'))

    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('has no axe violations', async () => {
    const view = render(<SearchField label='Search apps' onSearch={vi.fn()} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('a search field with a starting value', () => {
  it('starts with the value the address carried', () => {
    render(<SearchField label='Search apps' defaultValue='clip' onSearch={vi.fn<(query: string) => void>()} />)

    expect(screen.getByRole('searchbox')).toHaveValue('clip')
  })
})

describe('the field’s hydration marker', () => {
  it('says once the client has taken it over, so a test types after the field can listen', () => {
    // WebKit on a slow runner typed into the field before hydration and nothing heard it (pull request #14).
    const view = render(<SearchField label='Search apps' onSearch={vi.fn<(query: string) => void>()} />)

    expect(view.container.querySelector('[data-slot="search-field"]')).toHaveAttribute('data-hydrated', 'true')
  })
})
