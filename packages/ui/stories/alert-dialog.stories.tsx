import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@altshelf/ui/components/alert-dialog'
import { Button } from '@altshelf/ui/components/button'

/**
 * A question that must be answered. It opens with the keyboard on the answer that changes nothing, which only a browser
 * can show: UI SDK asks which buttons are visible, and that takes a layout.
 */
const meta = {
  title: 'UI/AlertDialog',
  component: AlertDialog,
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant='outline' />}>Remove</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove this source?</AlertDialogTitle>
          <AlertDialogDescription>Its apps go with it.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction variant='destructive'>Remove it</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Remove' }))
    const question = await screen.findByRole('alertdialog', { name: 'Remove this source?' })

    await waitFor(() => expect(within(question).getByRole('button', { name: 'Keep it' })).toHaveFocus())
  }
} satisfies Meta<typeof AlertDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Phone: Story = { globals: { viewport: { value: 'phone' } } }
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } }
