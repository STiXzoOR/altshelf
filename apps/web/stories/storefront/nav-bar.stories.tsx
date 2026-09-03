import { Share01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { NavBar } from '@/components/storefront/nav-bar'

/**
 * Phone and tablet only — from `lg` the sidebar does this job and the bar is not rendered. It takes `collapsed`
 * rather than measuring, so both states are here to look at rather than something to scroll a canvas for.
 */
const meta: Meta<typeof NavBar> = {
  title: 'Storefront/Nav bar',
  component: NavBar,
  parameters: { layout: 'fullscreen' },
  args: { title: 'Delta', collapsed: true },
  decorators: [
    (Story) => (
      <div className='relative h-40 bg-muted/40'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof NavBar>

/** Over a page's own large title: transparent, and its title kept from a reader. */
export const Transparent: Story = { args: { collapsed: false, backHref: '/apps', backLabel: 'Back' } }

/** Once the large title has scrolled under it. */
export const Collapsed: Story = { args: { backHref: '/apps', backLabel: 'Back' } }

/** At the top of a section, where there is no back. */
export const WithoutBack: Story = { args: { title: 'Apps' } }

export const WithATrailingControl: Story = {
  args: {
    backHref: '/apps',
    backLabel: 'Back',
    trailing: (
      <Button variant='ghost' size='icon-sm' aria-label='Share'>
        <Icon icon={Share01Icon} size={20} />
      </Button>
    )
  }
}
