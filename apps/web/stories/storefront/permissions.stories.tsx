import { Key01Icon, UserLock01Icon, UserRemove01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Permissions } from '@/components/storefront/permissions'

/**
 * The caller describes the keys — `@altshelf/core/permissions` does it — and passes words. An entitlement key is
 * exactly the reverse-DNS identifier constraint 11 keeps off the screen.
 */
const meta: Meta<typeof Permissions> = {
  title: 'Storefront/Permissions',
  component: Permissions,
  parameters: { layout: 'padded' },
  args: {
    okLabel: 'OK',
    cards: [
      {
        icon: UserLock01Icon,
        title: 'Privacy',
        text: 'Delta may ask to use the following.',
        items: [
          { name: 'Camera', description: 'Scan a game cartridge label to find its box art.' },
          { name: 'Photos', description: 'Save a screenshot of your game.' }
        ]
      },
      {
        icon: Key01Icon,
        title: 'Entitlements',
        text: 'Extra permissions that grant access to system services, some of them sensitive.',
        items: [
          { name: 'Increased Memory Limit', description: 'Uses more memory than iOS normally allows an app.' },
          {
            name: '3 more system entitlements',
            description:
              'com.apple.developer.kernel.increased-memory-limit\ncom.apple.developer.carplay-audio\ncom.apple.security.application-groups'
          }
        ]
      }
    ]
  }
}

export default meta
type Story = StoryObj<typeof Permissions>

export const Default: Story = {}

/** A publisher who declared nothing at all: the card explains that rather than being omitted. */
export const NothingDeclared: Story = {
  args: {
    cards: [
      {
        icon: UserRemove01Icon,
        title: 'No Privacy Usage Declared',
        text: 'The developer has not specified any permissions for this app.',
        items: []
      }
    ]
  }
}
