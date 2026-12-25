import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { brandIconSvg, type IconAppearance } from '@altshelf/ui/brand/icon'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { Wordmark } from '@altshelf/ui/brand/wordmark'

const SIZES = [16, 28, 64, 256]
const TONES = ['key', 'icon', 'mono'] as const
const APPEARANCES: readonly IconAppearance[] = ['default', 'light', 'dark', 'tinted']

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

/** The word beside the small mark in the sidebar, and larger. */
export const Word: Story = {
  render: () => (
    <div className='flex flex-col items-start gap-6 text-foreground'>
      <Wordmark className='h-3.75' />
      <Wordmark className='h-8' />
      <Wordmark className='h-20' />
    </div>
  )
}

export const WordInDark: Story = { ...Word, globals: { theme: 'dark' } }

/** The icon as the raster files are drawn from it, in the four appearances a Home Screen can ask for. */
export const Icons: Story = {
  render: () => (
    <div className='flex gap-6'>
      {APPEARANCES.map((appearance) => (
        <img
          key={appearance}
          src={`data:image/svg+xml,${encodeURIComponent(brandIconSvg({ appearance, shape: 'squircle' }))}`}
          alt={`AltShelf, ${appearance}`}
          width={128}
          height={128}
        />
      ))}
    </div>
  )
}

export const IconsInDark: Story = { ...Icons, globals: { theme: 'dark' } }
