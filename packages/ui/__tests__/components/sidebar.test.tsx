import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { Sidebar, SidebarProvider, SidebarRail, SidebarTrigger } from '../../src/components/sidebar'

/**
 * The registry's sidebar persists its open state to a `sidebar_state` cookie, and its RSC example reads that
 * cookie in the layout. §7.2 forbids a page reading cookies at all: one read makes every page dynamic and the
 * static shell is gone. ADR 0032 records the decision.
 *
 * The cookie _write_ on its own is harmless. It is removed anyway, because a value nobody writes is a value
 * nobody is tempted to read.
 *
 * Nothing replaces it in this package. Remembering the state is a product decision and this package holds no
 * storage, so it belongs to the caller through `open` and `onOpenChange` — and the one sidebar this repository
 * renders is `collapsible="none"`, which has no state to remember at all.
 */

const source = readFileSync(join(import.meta.dirname, '../../src/components/sidebar.tsx'), 'utf8')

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

  it('is not replaced by any other storage inside the package', () => {
    expect(source).not.toContain('localStorage')
    expect(source).not.toContain('sessionStorage')
    expect(source).not.toContain('usePreference')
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
    stubScreen({ width: 1280 })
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

  it('hands the state to the caller rather than storing it anywhere', async () => {
    stubScreen({ width: 1280 })
    const onOpenChange = vi.fn()
    render(
      <SidebarProvider open onOpenChange={onOpenChange}>
        <Sidebar />
        <SidebarTrigger />
      </SidebarProvider>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Toggle Sidebar' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(localStorage.length).toBe(0)
  })

  it.each([{ ctrlKey: true }, { metaKey: true }])('leaves the browser its own shortcuts: %o and B', (held) => {
    render(
      <SidebarProvider>
        <Sidebar collapsible='none' />
      </SidebarProvider>
    )

    // `fireEvent` answers whether the browser may go on with it.
    expect(fireEvent.keyDown(window, { key: 'b', ...held })).toBe(true)
  })
})

describe('the rail', () => {
  it('sends no form that it stands in', () => {
    const view = render(
      <SidebarProvider>
        <SidebarRail />
      </SidebarProvider>
    )

    expect(view.container.querySelector('[data-slot="sidebar-rail"]')).toHaveAttribute('type', 'button')
  })
})
