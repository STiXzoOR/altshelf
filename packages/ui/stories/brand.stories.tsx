import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'

const SIZES = [16, 28, 64, 256]
const TONES = ['key', 'icon', 'mono'] as const

const meta = {
  title: 'UI/Brand',
  component: LogoMark,
  args: { size: 64, title: 'AltShelf' },
  argTypes: {
    tone: { control: 'select', options: TONES },
    variant: { control: 'select', options: ['full', 'small'] }
  }
} satisfies Meta<typeof LogoMark>

export default meta
type Story = StoryObj<typeof meta>

export const Mark: Story = {}

/** Every tone at a tab's size, the sidebar's, and the full mark's, small and large. */
export const Tones: Story = {
  render: () => (
    <div className='flex flex-col gap-6 text-foreground'>
      {TONES.map((tone) => (
        <div key={tone} className='flex items-end gap-6'>
          {SIZES.map((size) => (
            <LogoMark key={size} size={size} tone={tone} title={`AltShelf, ${tone}, ${size}`} />
          ))}
        </div>
      ))}
    </div>
  )
}

export const TonesInDark: Story = { ...Tones, globals: { theme: 'dark' } }
