import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { buttonVariants } from '@altshelf/ui/components/button'
import { BackLink } from '@/components/storefront/back-link'

/** Back to the page the reader came from when it was one of ours, and to the page above otherwise. */
const meta: Meta<typeof BackLink> = {
  title: 'Storefront/Back link',
  component: BackLink,
  args: {
    href: '/apps',
    label: 'Back',
    className: buttonVariants({ variant: 'outline', size: 'icon-lg' })
  }
}

export default meta
type Story = StoryObj<typeof BackLink>

export const Default: Story = {}
