import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@altshelf/ui/components/button'
import {
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverDescription,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger
} from '@altshelf/ui/components/responsive-popover'
import { ColourfulPage } from './colourful-page'

const words = (
  <>
    <ResponsivePopoverTitle>Choose a store</ResponsivePopoverTitle>
    <ResponsivePopoverDescription>Get opens it from now on.</ResponsivePopoverDescription>
    <ResponsivePopoverBody>Every store this source works with is listed here.</ResponsivePopoverBody>
    <ResponsivePopoverClose render={<Button />}>Done</ResponsivePopoverClose>
  </>
)

/** A popover beside its button, and on a phone a sheet. One tree for both. */
const meta = {
  title: 'UI/ResponsivePopover',
  component: ResponsivePopover,
  parameters: { layout: 'fullscreen' },
  args: { children: null },
  render: () => (
    <ColourfulPage>
      <ResponsivePopover>
        <ResponsivePopoverTrigger render={<Button />}>Get</ResponsivePopoverTrigger>
        <ResponsivePopoverContent closeLabel='Close'>{words}</ResponsivePopoverContent>
      </ResponsivePopover>
    </ColourfulPage>
  )
} satisfies Meta<typeof ResponsivePopover>

export default meta
type Story = StoryObj<typeof meta>

const opensAs =
  (shell: string): NonNullable<Story['play']> =>
  async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Get' }))

    await expect(await screen.findByRole('dialog', { name: 'Choose a store' })).toHaveAttribute('data-slot', shell)
  }

export const Phone: Story = { globals: { viewport: { value: 'phone' } }, play: opensAs('drawer-popup') }
export const Tablet: Story = { globals: { viewport: { value: 'tablet' } }, play: opensAs('popover-content') }
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, play: opensAs('popover-content') }

const ROWS = Array.from({ length: 30 }, (_, index) => `App ${index + 1}`)

/** One popover for a whole list, pointed at whichever row was pressed: how the Get flow serves a page. */
function List() {
  const [rows, setRows] = React.useState(ROWS)
  const [row, setRow] = React.useState<string>()
  const [anchor, setAnchor] = React.useState<Element | null>(null)

  return (
    <ColourfulPage>
      {rows.map((name) => (
        <Button
          key={name}
          onClick={(event) => {
            setRow(name)
            setAnchor(event.currentTarget)
          }}
        >
          {name}
        </Button>
      ))}
      <ResponsivePopover open={anchor !== null} onOpenChange={(open) => (open ? undefined : setAnchor(null))}>
        <ResponsivePopoverContent anchor={anchor} closeLabel='Close'>
          <ResponsivePopoverTitle>{row}</ResponsivePopoverTitle>
          <Button variant='secondary' onClick={() => setRows(rows.filter((name) => name !== row))}>
            Take it away
          </Button>
        </ResponsivePopoverContent>
      </ResponsivePopover>
    </ColourfulPage>
  )
}

/** It keeps to its row as the page scrolls, and closes when the row is taken off the page. */
export const AnchoredToARow: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => <List />,
  play: async (context) => {
    const canvas = within(context.canvasElement)
    const row = canvas.getByRole('button', { name: 'App 8' })
    await userEvent.click(row)
    const popup = await screen.findByRole('dialog', { name: 'App 8' })
    const gap = () => Math.round(popup.getBoundingClientRect().top - row.getBoundingClientRect().bottom)
    await waitFor(() => expect(gap()).toBe(4))

    const before = row.getBoundingClientRect().top
    window.scrollBy({ top: 150, behavior: 'instant' })
    await waitFor(() => expect(Math.round(before - row.getBoundingClientRect().top)).toBe(150))
    await waitFor(() => expect(gap()).toBe(4))

    await userEvent.click(within(popup).getByRole('button', { name: 'Take it away' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  }
}

/** A row that scrolls off the screen is still on the page, so its popover goes with it and is there on the way back. */
export const RowOutOfView: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => <List />,
  play: async (context) => {
    const row = within(context.canvasElement).getByRole('button', { name: 'App 2' })
    await userEvent.click(row)
    const popup = await screen.findByRole('dialog', { name: 'App 2' })
    const gap = () => Math.round(popup.getBoundingClientRect().top - row.getBoundingClientRect().bottom)
    await waitFor(() => expect(gap()).toBe(4))

    window.scrollTo({ top: 600, behavior: 'instant' })
    await waitFor(() => expect(row.getBoundingClientRect().bottom).toBeLessThan(0))
    window.scrollTo({ top: 0, behavior: 'instant' })

    await waitFor(() => expect(gap()).toBe(4))
    await expect(popup).toBeVisible()
  }
}
