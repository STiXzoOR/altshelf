import { ArrowDown01Icon, Menu02Icon, PlusSignSquareIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, screen, within } from 'storybook/test'
import { InstallSheet } from '@/components/storefront/install-sheet'

/** Add to Home Screen: a sheet from the foot of a phone, a dialog elsewhere. */
const meta: Meta<typeof InstallSheet> = {
  title: 'Storefront/Install sheet',
  component: InstallSheet,
  parameters: { layout: 'fullscreen' },
  args: {
    open: true,
    onOpenChange: fn(),
    onInstall: fn(),
    words: {
      title: 'Put AltShelf on your Home Screen',
      lede: 'It opens like an app and keeps the pages you’ve seen for when you’re offline.',
      install: 'Install',
      notNow: 'Not now',
      close: 'Close'
    },
    steps: undefined
  },
  decorators: [
    (Story) => (
      <div className='h-dvh'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof InstallSheet>

/** Where there is no prompt: what to press, in order, each with the sign it has in the browser. */
export const Steps: Story = {
  args: {
    steps: [
      { icon: Menu02Icon, label: 'Tap Share. It may be in the menu beside the address.' },
      { icon: ArrowDown01Icon, label: 'Tap View More, or scroll down' },
      { icon: PlusSignSquareIcon, label: 'Choose Add to Home Screen' },
      { icon: Tick02Icon, label: 'Tap Add' }
    ]
  },
  play: async (context) => {
    const sheet = await screen.findByRole('dialog', { name: context.args.words.title })
    await expect(within(sheet).getAllByRole('listitem')).toHaveLength(4)
  }
}

/** Where the browser installs by itself. */
export const Prompt: Story = {
  play: async (context) => {
    const sheet = await screen.findByRole('dialog', { name: context.args.words.title })
    await expect(within(sheet).getByRole('button', { name: 'Install' })).toBeInTheDocument()
  }
}

export const StepsOnAPhone: Story = { ...Steps, globals: { viewport: { value: 'phone', isRotated: false } } }
export const StepsOnAnIPad: Story = { ...Steps, globals: { viewport: { value: 'tablet', isRotated: false } } }
export const StepsOnADesktop: Story = { ...Steps, globals: { viewport: { value: 'desktop', isRotated: false } } }
export const PromptOnAPhone: Story = { ...Prompt, globals: { viewport: { value: 'phone', isRotated: false } } }
export const PromptOnAnIPad: Story = { ...Prompt, globals: { viewport: { value: 'tablet', isRotated: false } } }
export const PromptOnADesktop: Story = { ...Prompt, globals: { viewport: { value: 'desktop', isRotated: false } } }
