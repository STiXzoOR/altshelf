import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@altshelf/ui/components/button'
import { ActionSheet } from '@/components/storefront/action-sheet'

/**
 * An action with a destination is a link and one without is a button. The QR tile is the page's — encoding a deep
 * link is not a sheet's job, and a sheet that owned an encoder would carry it into every route that opens one.
 */
const meta: Meta<typeof ActionSheet> = {
  title: 'Storefront/Action sheet',
  component: ActionSheet
}

export default meta
type Story = StoryObj<typeof ActionSheet>

const ACTIONS = [
  { id: 'pal', label: 'Install with AltStore PAL', href: 'altstore://install?url=x', stores: ['pal'] as const },
  { id: 'classic', label: 'Install with AltStore Classic', href: 'altstore://source?url=y' },
  { id: 'sidestore', label: 'Install with SideStore', href: 'sidestore://source?url=y' },
  { id: 'copy', label: 'Copy source URL', copyValue: 'https://example.invalid/source.json' }
]

export const Default: Story = {
  render: () => {
    const [open, setOpen] = React.useState(false)

    return (
      <>
        <Button onClick={() => setOpen(true)}>Get Delta</Button>
        <ActionSheet
          open={open}
          onOpenChange={setOpen}
          title='Get Delta'
          actions={ACTIONS}
          cancelLabel='Cancel'
          copiedLabel='Copied'
        />
      </>
    )
  }
}

/** With the page's own tile beside the actions, which appears only from 640px. */
export const WithAnAside: Story = {
  render: () => {
    const [open, setOpen] = React.useState(false)

    return (
      <>
        <Button onClick={() => setOpen(true)}>Get Delta</Button>
        <ActionSheet
          open={open}
          onOpenChange={setOpen}
          title='Get Delta'
          actions={ACTIONS}
          cancelLabel='Cancel'
          copiedLabel='Copied'
          aside={<div className='grid size-28 place-items-center rounded-xl bg-muted text-xs'>QR</div>}
        />
      </>
    )
  }
}
