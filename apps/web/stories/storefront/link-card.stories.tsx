import { InternetAntenna02Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LinkCard } from '@/components/storefront/link-card'

const meta: Meta<typeof LinkCard> = {
  title: 'Storefront/Link card',
  component: LinkCard,
  args: {
    href: '/sources',
    icon: InternetAntenna02Icon,
    title: 'Browse every source',
    text: '285 sources, from official to community'
  }
}

export default meta

export const Default: StoryObj<typeof LinkCard> = {}
