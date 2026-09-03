import { ThemeProvider } from 'next-themes'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { ThemeToggle } from '@/components/storefront/theme-toggle'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** Appearance, through next-themes rather than through a preference of our own. */

const OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
] as const

function renderToggle() {
  return render(
    <ThemeProvider attribute='class' storageKey='theme'>
      <ThemeToggle label='Appearance' options={OPTIONS} />
    </ThemeProvider>
  )
}

beforeEach(() => {
  localStorage.clear()
  stubMatchMediaAtWidth(1280)
})
afterEach(() => vi.unstubAllGlobals())

describe('theme-toggle', () => {
  it('offers the three appearances', async () => {
    renderToggle()

    expect(await screen.findByRole('button', { name: 'System' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Light' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dark' })).toBeInTheDocument()
  })

  it('hands the choice to next-themes, which owns the class on the document', async () => {
    renderToggle()
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('has no axe violations', async () => {
    const view = renderToggle()
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
