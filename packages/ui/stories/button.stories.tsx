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
        'glass',
        'tint',
        'tint-outline'
      ]
    },
    size: { control: 'select', options: ['xs', 'sm', 'default', 'lg'] }
  }
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Outline: Story = { args: { variant: 'outline' } }
export const Small: Story = { args: { size: 'sm' } }

/** The App Store's Get: the key colour, capitals, fully round. */
export const Pill: Story = { args: { variant: 'pill', size: 'sm' } }

/** On a publisher's colour: the foreground as the pill and the tint as its words, and the outline beside it. */
export const OnATint: Story = {
  render: () => (
    <div className='flex items-center gap-2.5 rounded-3xl bg-tint p-6 text-tint-foreground'>
      <Button variant='tint' size='sm'>
        Get
      </Button>
      <Button variant='tint-outline' size='sm'>
        Share
      </Button>
    </div>
  )
}
