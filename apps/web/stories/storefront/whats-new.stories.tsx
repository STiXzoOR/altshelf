import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { WhatsNew } from '@/components/storefront/whats-new'

/**
 * What's New, as `apps.apple.com` lays it out: the notes on the left, the version and its date on the right from
 * `lg`, the Version history link at the end of the title row. Below `lg` the version line sits above the notes.
 */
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
    historyHref: '/apps/delta/versions',
    historyLabel: 'Version history',
    emptyLabel: 'No release notes for this version.'
  }
}

export default meta
type Story = StoryObj<typeof WhatsNew>

export const Default: Story = {}

/** A version the feed gave no notes for still has a version and a date. */
export const WithoutNotes: Story = { args: { notes: undefined } }
