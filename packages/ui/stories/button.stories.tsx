import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@altshelf/ui/components/button'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Get' },
  argTypes: {
    variant: { control: 'select', options: ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] },
    size: { control: 'select', options: ['xs', 'sm', 'default', 'lg'] }
  }
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Outline: Story = { args: { variant: 'outline' } }
export const Small: Story = { args: { size: 'sm' } }
