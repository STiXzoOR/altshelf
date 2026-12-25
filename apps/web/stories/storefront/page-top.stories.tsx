import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { PageTop } from '@/components/storefront/page-top'
import { headerTop, washTop } from '@/lib/page-top'

const VIOLET = 'oklch(0.55 0.27 297)'

/**
 * The colour an iPhone shows behind its clock while a page is at its top. It draws nothing itself: the square is painted
 * with what it hands to the page.
 */
const meta: Meta<typeof PageTop> = {
  title: 'Storefront/Page top',
  component: PageTop,
  args: washTop({ tint: VIOLET, hasArt: true }),
  decorators: [
    (Story) => (
      <div className='size-24 rounded-2xl bg-(--page-top)'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof PageTop>

export const AWash: Story = {}

/** A header is the same in light and dark. */
const header = headerTop({ tint: VIOLET, hasArt: true, colours: [] })
export const AHeader: Story = { args: { light: header, dark: header } }
