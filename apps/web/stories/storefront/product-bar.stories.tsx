import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { Button } from '@altshelf/ui/components/button'
import { AppIcon } from '@/components/storefront/app-icon'
import { ProductBar } from '@/components/storefront/product-bar'

/** On a phone, scroll: the bar slides in between 250 and 330px. There is none on an iPad or a desktop. */
const meta: Meta<typeof ProductBar> = {
  title: 'Storefront/Product bar',
  component: ProductBar,
  parameters: { layout: 'fullscreen' },
  args: {
    title: DELTA.app.name,
    back: { href: '/apps', label: 'Back' },
    icon: <AppIcon app={DELTA.app} size='card' className='size-8' />,
    action: (
      <Button variant='pill' size='pill'>
        Get
      </Button>
    )
  },
  decorators: [
    (Story) => (
      <div className='h-[200svh] p-6'>
        <Story />
        <p className='mt-24 text-body'>Scroll down on a phone.</p>
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof ProductBar>

export const Default: Story = {}

/** A long name gives way to Get. */
export const ALongName: Story = { args: { title: 'An application whose publisher had a great deal to say' } }
