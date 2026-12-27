import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ResponsiveDialog, ResponsiveDialogTrigger } from '@altshelf/ui/components/responsive-dialog'
import { ResponsivePopover, ResponsivePopoverTrigger } from '@altshelf/ui/components/responsive-popover'
import { stubScreen } from '@altshelf/vitest-config/match-media'

/**
 * What moves a sheet is a file of its own, which UI SDK fetches while the page is idle if it can tell that one may open.
 * It asks once, as the dialog is made, and the page the server drew knows no phone at that time. Without this the first
 * tap on a phone waits for the network.
 *
 * The idle time never comes here, so the file stays unfetched and each of these is the first.
 */
afterEach(() => {
  vi.unstubAllGlobals()
})

const shells: [string, ReactNode][] = [
  [
    'dialog',
    <ResponsiveDialog key='dialog'>
      <ResponsiveDialogTrigger>Settings</ResponsiveDialogTrigger>
    </ResponsiveDialog>
  ],
  [
    'popover',
    <ResponsivePopover key='popover'>
      <ResponsivePopoverTrigger>Get</ResponsivePopoverTrigger>
    </ResponsivePopover>
  ]
]

function hydrate(page: ReactNode): ReturnType<typeof vi.fn> {
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = renderToString(page)
  const whenIdle = vi.fn()
  vi.stubGlobal('requestIdleCallback', whenIdle)
  render(page, { container, hydrate: true })
  return whenIdle
}

it.each(shells)('a %s from the server has the sheet’s code fetched ahead on a phone', (_name, page) => {
  stubScreen({ width: 390, height: 844, hasTouch: true })

  expect(hydrate(page)).toHaveBeenCalled()
})

it.each(shells)('a %s fetches none of it on a desktop', (_name, page) => {
  stubScreen({ width: 1440 })

  expect(hydrate(page)).not.toHaveBeenCalled()
})
