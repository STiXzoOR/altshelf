import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { VersionsOverlay } from '@/components/storefront/versions-overlay'

/** A desktop's version history, over the app's page. The list scrolls inside it. */
const meta: Meta<typeof VersionsOverlay> = {
  title: 'Storefront/Versions overlay',
  component: VersionsOverlay,
  args: {
    open: true,
    onOpenChange: () => undefined,
    title: 'Version History',
    description: 'Delta · STiX Apps',
    closeLabel: 'Close',
    opener: () => null,
    children: (
      <ol>
        {['1.7.1', '1.7.0', '1.6.2'].map((version) => (
          <li key={version} className='border-b-[0.5px] border-border py-4 last:border-0'>
            {version}
          </li>
        ))}
      </ol>
    )
  }
}

export default meta
type Story = StoryObj<typeof VersionsOverlay>

export const Open: Story = {}
