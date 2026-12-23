import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@altshelf/ui/components/button'
import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogTitle,
  ResponsiveAlertDialogTrigger
} from '@altshelf/ui/components/responsive-alert-dialog'

/**
 * The same question as `AlertDialog`, as a sheet on a phone. The answer that changes nothing has the keyboard in either
 * shell, though a phone puts it at the foot.
 */
const meta = {
  title: 'UI/ResponsiveAlertDialog',
  component: ResponsiveAlertDialog,
  args: { children: null },
  render: () => (
    <ResponsiveAlertDialog>
      <ResponsiveAlertDialogTrigger render={<Button variant='outline' />}>Close</ResponsiveAlertDialogTrigger>
      <ResponsiveAlertDialogContent>
        <ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogTitle>Leave without saving?</ResponsiveAlertDialogTitle>
          <ResponsiveAlertDialogDescription>What you wrote goes.</ResponsiveAlertDialogDescription>
        </ResponsiveAlertDialogHeader>
        <ResponsiveAlertDialogFooter>
          <ResponsiveAlertDialogCancel>Stay</ResponsiveAlertDialogCancel>
          <ResponsiveAlertDialogAction variant='destructive'>Leave</ResponsiveAlertDialogAction>
        </ResponsiveAlertDialogFooter>
      </ResponsiveAlertDialogContent>
    </ResponsiveAlertDialog>
  )
} satisfies Meta<typeof ResponsiveAlertDialog>

export default meta
type Story = StoryObj<typeof meta>

/** Opens the question, and holds it to the shell of its size and to where the keyboard starts. */
const startsOnStay =
  (shell: string): NonNullable<Story['play']> =>
  async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Close' }))
    const question = await screen.findByRole('alertdialog', { name: 'Leave without saving?' })

    await expect(question).toHaveAttribute('data-slot', shell)
    await waitFor(() => expect(within(question).getByRole('button', { name: 'Stay' })).toHaveFocus())
  }

export const Phone: Story = { globals: { viewport: { value: 'phone' } }, play: startsOnStay('drawer-popup') }
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: startsOnStay('alert-dialog-content')
}
