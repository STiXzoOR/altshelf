import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { HealthDot } from '@/components/storefront/health-dot'

/** The dot is decoration; the words are the content. Below `lg` the words are for readers only. */
const LABELS = { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }

const meta: Meta<typeof HealthDot> = {
  title: 'Storefront/Health dot',
  component: HealthDot,
  args: { health: 'healthy', labels: LABELS }
}

export default meta
type Story = StoryObj<typeof HealthDot>

export const EveryState: Story = {
  render: () => (
    <div className='flex flex-col items-start gap-3'>
      <HealthDot health='healthy' labels={LABELS} />
      <HealthDot health='degraded' labels={LABELS} />
      <HealthDot health='unreachable' labels={LABELS} />
    </div>
  )
}
