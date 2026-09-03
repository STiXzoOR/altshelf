import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@altshelf/ui/components/button'
import { Lightbox } from '@/components/storefront/lightbox'

/** A centred dialog at every size: a drawer would show less of the picture than the row it was opened from. */
const meta: Meta<typeof Lightbox> = {
  title: 'Storefront/Lightbox',
  component: Lightbox
}

export default meta
type Story = StoryObj<typeof Lightbox>

export const Default: Story = {
  render: () => {
    const [open, setOpen] = React.useState(false)

    return (
      <>
        <Button onClick={() => setOpen(true)}>Open screenshot</Button>
        <Lightbox
          open={open}
          onOpenChange={(next) => setOpen(next)}
          src='https://placehold.co/600x1300/1c1c1e/f2f2f7/png'
          alt='Delta iPhone screenshot 1'
          closeLabel='Close'
        />
      </>
    )
  }
}
