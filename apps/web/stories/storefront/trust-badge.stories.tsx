import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { TrustBadge } from '@/components/storefront/trust-badge'

/** The word is the signal and the colour reinforces it — a badge separated only by hue says nothing to a reader. */
const LABELS = {
  official: 'Official',
  developer: 'Developer',
  community: 'Community',
  unverified: 'Unverified'
}

const meta: Meta<typeof TrustBadge> = {
  title: 'Storefront/Trust badge',
  component: TrustBadge,
  args: { trust: 'official', labels: LABELS }
}

export default meta
type Story = StoryObj<typeof TrustBadge>

export const EveryLevel: Story = {
  render: () => (
    <div className='flex flex-wrap items-center gap-2'>
      <TrustBadge trust='official' labels={LABELS} />
      <TrustBadge trust='developer' labels={LABELS} />
      <TrustBadge trust='community' labels={LABELS} />
      <TrustBadge trust='unverified' labels={LABELS} />
    </div>
  )
}
