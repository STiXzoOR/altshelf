import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { WhatsNew } from '@/components/storefront/whats-new'

/** The version and its date, then its notes, with the way to every other version at the end of the title. */
const meta: Meta<typeof WhatsNew> = {
  title: "Storefront/What's New",
  component: WhatsNew,
  parameters: { layout: 'padded' },
  args: {
    title: "What's New",
    notes: [
      'Nintendo DS support, with both screens.',
      'A control layout you can move where you like.',
      'Fixed keyboard support on iOS 26.',
      'Fixed the "outdated emulator" error with RetroAchievements.'
    ].join('\n'),
    versionLabel: 'Version 1.7.1',
    dateLabel: '8 April 2025',
    moreLabel: 'More',
    history: <a href='/apps/delta/versions'>Version History</a>,
    emptyLabel: 'No release notes for this version.'
  }
}

export default meta
type Story = StoryObj<typeof WhatsNew>

export const Default: Story = {}

/** A version the feed gave no notes for still has a version and a date. */
export const WithoutNotes: Story = { args: { notes: undefined } }
