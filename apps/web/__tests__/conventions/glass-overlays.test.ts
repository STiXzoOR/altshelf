import { createElement as h, type ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from '@altshelf/ui/components/alert-dialog'
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList
} from '@altshelf/ui/components/autocomplete'
import { Dialog, DialogContent, DialogTitle } from '@altshelf/ui/components/dialog'
import { Drawer, DrawerContent, DrawerTitle } from '@altshelf/ui/components/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@altshelf/ui/components/dropdown-menu'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@altshelf/ui/components/popover'
import { Sheet, SheetContent, SheetTitle } from '@altshelf/ui/components/sheet'

/**
 * Every overlay is thick glass (redesign §4.2 and the plan's amendment 21), and glass goes out quietly: under an ancestor
 * with an opacity, a filter or glass of its own it frosts nothing. So each renders at the end of the page, away from what
 * opened it, and what fades is a wrapper inside the surface and never the surface.
 */
interface Overlay {
  /** The slot of its surface. */
  surface: string
  /** The slot of what fades in it. A drawer and a sheet travel in from past the edge and fade nothing. */
  body?: string
  /** What moves one that fades nothing. */
  travels?: RegExp
  tree: ReactNode
}

const OVERLAYS: Record<string, Overlay> = {
  popover: {
    surface: 'popover-content',
    body: 'popover-body',
    tree: h(
      Popover,
      { defaultOpen: true },
      h(PopoverTrigger, null, 'Open'),
      h(PopoverContent, null, h(PopoverTitle, null, 'Words'))
    )
  },
  'dropdown-menu': {
    surface: 'dropdown-menu-content',
    body: 'dropdown-menu-body',
    tree: h(
      DropdownMenu,
      { defaultOpen: true },
      h(DropdownMenuTrigger, null, 'Open'),
      h(DropdownMenuContent, null, h(DropdownMenuItem, null, 'Words'))
    )
  },
  'dropdown-menu, a submenu': {
    surface: 'dropdown-menu-sub-content',
    body: 'dropdown-menu-body',
    tree: h(
      DropdownMenu,
      { defaultOpen: true },
      h(DropdownMenuTrigger, null, 'Open'),
      h(
        DropdownMenuContent,
        null,
        h(
          DropdownMenuSub,
          { defaultOpen: true },
          h(DropdownMenuSubTrigger, null, 'More'),
          h(DropdownMenuSubContent, null, h(DropdownMenuItem, null, 'Words'))
        )
      )
    )
  },
  autocomplete: {
    surface: 'autocomplete-content',
    body: 'autocomplete-body',
    tree: h(
      Autocomplete,
      { defaultOpen: true },
      h(AutocompleteInput, { 'aria-label': 'Search' }),
      h(AutocompleteContent, null, h(AutocompleteList, null, h(AutocompleteItem, { value: 'words' }, 'Words')))
    )
  },
  dialog: {
    surface: 'dialog-content',
    body: 'dialog-body',
    tree: h(Dialog, { defaultOpen: true }, h(DialogContent, { showCloseButton: false }, h(DialogTitle, null, 'Words')))
  },
  'alert-dialog': {
    surface: 'alert-dialog-content',
    body: 'alert-dialog-body',
    tree: h(AlertDialog, { defaultOpen: true }, h(AlertDialogContent, null, h(AlertDialogTitle, null, 'Words')))
  },
  sheet: {
    surface: 'sheet-content',
    travels: /(^| )transition-\[translate\]( |$)/,
    tree: h(Sheet, { defaultOpen: true }, h(SheetContent, null, h(SheetTitle, null, 'Words')))
  },
  drawer: {
    surface: 'drawer-popup',
    // UI SDK writes its place, and its own lift goes with its progress.
    travels: /var\(--drawer-progress,1\)/,
    tree: h(Drawer, { defaultOpen: true }, h(DrawerContent, null, h(DrawerTitle, null, 'Words')))
  }
}

async function open(overlay: Overlay): Promise<HTMLElement> {
  render(h('div', { 'data-testid': 'host' }, overlay.tree))
  await screen.findByText('Words')

  return document.querySelector<HTMLElement>(`[data-slot="${overlay.surface}"]`)!
}

describe.each(Object.entries(OVERLAYS))('%s', (name, overlay) => {
  it(`${name} paints its surface with material-glass-thick`, async () => {
    const surface = await open(overlay)

    expect(surface).toHaveClass('material-glass-thick')
    // Each of these would take the glass's own ground, depth or edge away.
    expect(surface.className).not.toMatch(/(^|\s)(bg-|shadow-|ring-|border(\s|$|-))/)
  })

  it(`${name} renders through a Portal`, async () => {
    const surface = await open(overlay)

    expect(surface.closest('[data-testid=host]')).toBeNull()
    // The browser paints its top layer beside the page's root, so no ancestor's glass reaches a popover in it. A submenu
    // needs that: UI SDK renders it inside its menu.
    expect(surface.closest('[popover]')).not.toBeNull()
  })

  it(`${name} never fades the glass surface itself`, async () => {
    const surface = await open(overlay)

    expect(surface.className).not.toMatch(
      /fade-in|fade-out|opacity-0|transition-opacity|data-starting-style:opacity|animate-in|brightness-|before:backdrop/
    )
  })

  it(`${name} fades what is in it, or travels in from its edge and fades nothing`, async () => {
    const surface = await open(overlay)

    if (overlay.body === undefined) {
      const inside = [...surface.querySelectorAll('*')].map((element) => element.getAttribute('class') ?? '')

      expect(inside.join(' ')).not.toMatch(/(starting|ending)-style:opacity|fade-(in|out)|animate-/)
      expect(surface.className).toMatch(overlay.travels!)
      return
    }

    const body = surface.querySelector(`[data-slot="${overlay.body}"]`)

    expect(body).toContainElement(screen.getByText('Words'))
    expect(body).toHaveClass('transition-opacity', 'in-data-starting-style:opacity-0', 'in-data-ending-style:opacity-0')
  })
})

it('the phone sheet floats 8px in with 38px corners', async () => {
  expect(await open(OVERLAYS.drawer!)).toHaveClass('rounded-5xl', '[--drawer-inset:--spacing(2)]')
})

it.each([
  ['dialog', 'rounded-4xl'],
  ['alert-dialog', 'rounded-4xl'],
  ['popover', 'rounded-3xl'],
  ['autocomplete', 'rounded-3xl'],
  ['dropdown-menu', 'rounded-3xl'],
  ['dropdown-menu, a submenu', 'rounded-3xl']
])('dialogs take 32px corners and popovers and menus 28: %s', async (name, radius) => {
  expect(await open(OVERLAYS[name]!)).toHaveClass(radius)
})
