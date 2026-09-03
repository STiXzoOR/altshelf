import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Text } from '@/components/storefront/text'

/**
 * Publisher prose, rendered as text and never as markup. URLs become links by splitting on a pattern, so there is
 * no HTML to sanitise and nothing a feed can inject.
 */
const meta: Meta<typeof Text> = {
  title: 'Storefront/Text',
  component: Text,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className='max-w-prose'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof Text>

export const Default: Story = {
  args: { children: 'Delta is an all-in-one emulator for iOS.\n\nIt supports a range of classic consoles.' }
}

export const WithALink: Story = {
  args: { children: 'Full release notes are at https://example.invalid/notes for every version.' }
}

/** The "more" control appears only when the prose actually overflows, which is why this is measured at runtime. */
export const Clamped: Story = {
  args: {
    clamp: 3,
    moreLabel: 'more',
    children:
      'Delta is an all-in-one emulator for iOS. It supports Nintendo, Super Nintendo, Nintendo 64, Game Boy, Game Boy Color, Game Boy Advance, Nintendo DS and Sega Genesis, with controller skins, save states, cheat codes, fast forward, hold buttons and Dropbox or Google Drive sync for save files across devices.'
  }
}

/** Publisher prose whose language the feed declared, so a reader's synthesiser switches voice. */
export const InAnotherLanguage: Story = {
  args: { lang: 'de', children: 'Delta ist ein Emulator für iOS mit Unterstützung für viele klassische Konsolen.' }
}
