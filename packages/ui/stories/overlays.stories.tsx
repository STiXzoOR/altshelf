import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { Button } from '@altshelf/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@altshelf/ui/components/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@altshelf/ui/components/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@altshelf/ui/components/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger
} from '@altshelf/ui/components/popover'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@altshelf/ui/components/sheet'
import { ColourfulPage } from './colourful-page'

/** Every overlay that is glass, open over artwork of every colour (redesign §4.2). */
const meta = {
  title: 'UI/Overlays',
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'desktop' } },
  play: async () => {
    // Its words fade in, so they are there before they are seen.
    const words = await screen.findByText('Words on glass')
    await waitFor(() => expect(words).toBeVisible())
  }
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const SECONDARY = 'What the surface says of itself, in the quieter of its two colours.'

export const APopover: Story = {
  render: () => (
    <ColourfulPage>
      <Popover defaultOpen>
        <PopoverTrigger render={<Button />}>Open</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Words on glass</PopoverTitle>
            <PopoverDescription>{SECONDARY}</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </ColourfulPage>
  )
}

export const AMenu: Story = {
  render: () => (
    <ColourfulPage>
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger render={<Button />}>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Store</DropdownMenuLabel>
            <DropdownMenuItem>Words on glass</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSub defaultOpen>
            <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Feather</DropdownMenuItem>
              <DropdownMenuItem>LiveContainer</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive'>Remove</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ColourfulPage>
  )
}

export const ADialog: Story = {
  render: () => (
    <ColourfulPage>
      <Dialog defaultOpen>
        <DialogContent closeLabel='Close'>
          <DialogHeader>
            <DialogTitle>Words on glass</DialogTitle>
            <DialogDescription>{SECONDARY}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline'>Not now</Button>
            <Button>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ColourfulPage>
  )
}

export const ASheet: Story = {
  render: () => (
    <ColourfulPage>
      <Sheet defaultOpen>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Words on glass</SheetTitle>
            <SheetDescription>{SECONDARY}</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </ColourfulPage>
  )
}

export const ADrawer: Story = {
  globals: { viewport: { value: 'phone' } },
  render: () => (
    <ColourfulPage>
      <Drawer defaultOpen showSwipeHandle>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Words on glass</DrawerTitle>
            <DrawerDescription>{SECONDARY}</DrawerDescription>
          </DrawerHeader>
          <p className='p-4'>Its content.</p>
        </DrawerContent>
      </Drawer>
    </ColourfulPage>
  )
}
