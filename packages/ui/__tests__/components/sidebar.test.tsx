import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Sidebar, SidebarProvider, SidebarTrigger } from '../../src/components/sidebar'

/**
 * The registry's sidebar persists its open state to a `sidebar_state` cookie, and its RSC example reads that
 * cookie in the layout. §7.2 forbids a page reading cookies at all: one read makes every page dynamic and the
 * static shell is gone. ADR 0032 records the decision.
 *
 * The cookie _write_ on its own is harmless. It is removed anyway, because a value nobody writes is a value
 * nobody is tempted to read.
 */

const source = readFileSync(join(import.meta.dirname, '../../src/components/sidebar.tsx'), 'utf8')

function stubWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => {
    const clauses = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)]

    return {
      matches:
        clauses.length > 0 &&
        clauses.every(([, bound, value]) => (bound === 'min' ? width >= Number(value) : width <= Number(value))),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    }
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('the cookie', () => {
  it('is not written', () => {
    expect(source).not.toContain('document.cookie')
    expect(source).not.toContain('SIDEBAR_COOKIE_NAME')
    expect(source).not.toContain('SIDEBAR_COOKIE_MAX_AGE')
  })

  it('is replaced by the preference hook every other preference uses', () => {
    expect(source).toContain('usePreference')
  })
})

describe('the width', () => {
  it('is the measured 260px, not the registry 16rem', () => {
    expect(source).toMatch(/SIDEBAR_WIDTH = '260px'/)
    expect(source).toContain('--sidebar-width')
  })

  it('keeps the phone and icon widths the registry ships', () => {
    expect(source).toMatch(/SIDEBAR_WIDTH_MOBILE = '/)
    expect(source).toMatch(/SIDEBAR_WIDTH_ICON = '/)
  })
})

describe('rendering', () => {
  it('leaves the cookie jar alone', async () => {
    stubWidth(1280)
    document.cookie = 'consent=given; path=/'
    render(
      <SidebarProvider>
        <Sidebar />
        <SidebarTrigger />
      </SidebarProvider>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Toggle Sidebar' }))

    expect(document.cookie).toBe('consent=given')
  })

  it('remembers the state through localStorage', async () => {
    stubWidth(1280)
    render(
      <SidebarProvider>
        <Sidebar />
        <SidebarTrigger />
      </SidebarProvider>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Toggle Sidebar' }))

    expect(localStorage.getItem('sidebar')).toBe(JSON.stringify('collapsed'))
  })

  it('keeps the keyboard shortcut, which costs nothing on the client', () => {
    expect(source).toContain('SIDEBAR_KEYBOARD_SHORTCUT')
  })
})
