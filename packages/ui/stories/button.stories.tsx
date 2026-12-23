import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@altshelf/ui/components/button'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Get' },
  argTypes: {
    variant: {
      control: 'select',
      options: [
        'default',
        'outline',
        'secondary',
        'ghost',
        'destructive',
        'link',
        'pill',
        'filled',
        'glass',
        'tinted',
        'dark',
        'tint'
      ]
    },
    size: { control: 'select', options: ['xs', 'sm', 'default', 'lg', 'pill', 'pill-sm'] }
  }
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Outline: Story = { args: { variant: 'outline' } }
export const Small: Story = { args: { size: 'sm' } }

/** The App Store's Get: the key colour, capitals, fully round. */
export const Pill: Story = { args: { variant: 'pill', size: 'pill' } }
export const Filled: Story = { args: { variant: 'filled', size: 'pill' } }
export const SmallPill: Story = { args: { variant: 'pill', size: 'pill-sm' } }

/** The primary action: the key colour as glass. */
export const Tinted: Story = { args: { variant: 'tinted', size: 'lg' } }

/** On a publisher's colour: the foreground as the pill and the tint as its words, and glass beside it. */
export const OnATint: Story = {
  render: () => (
    <div className='flex items-center gap-2.5 rounded-3xl bg-tint p-6 text-tint-foreground'>
      <Button variant='tint' size='pill'>
        Get
      </Button>
      <Button variant='glass' size='pill'>
        Share
      </Button>
    </div>
  )
}
