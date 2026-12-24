import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import { GetButton } from '@/components/storefront/get-flow'
import { SourceRow } from '@/components/storefront/source-row'

const meta: Meta<typeof SourceRow> = {
  title: 'Storefront/Source row',
  component: SourceRow,
  args: {
    source: STIX,
    href: '/sources/stix',
    appCountLabel: '42 apps',
    trustLabels: { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' },
    flagLabels: { nsfw: 'Sensitive', tweaked: 'Tweaked', jailbreak: 'Jailbreak' },
    rule: true
  }
}

export default meta
type Story = StoryObj<typeof SourceRow>

export const Default: Story = {}

/** No icon, so its initial, and a name too long for a phone. */
export const WithoutAnIcon: Story = {
  args: {
    source: { ...FRINGE, name: 'A repository with a name that is longer than any phone is wide' },
    appCountLabel: '1 app'
  }
}

export const WithAnAdd: Story = {
  args: { action: <GetButton target={{ kind: 'source', slug: 'stix', name: 'STiX Apps' }} label='Add' /> }
}

/** A reviewer's warning stands before how much the source carries. */
export const Flagged: Story = {
  args: {
    source: { ...STIX, flags: ['jailbreak'] },
    action: <GetButton target={{ kind: 'source', slug: 'stix', name: 'STiX Apps' }} label='Add' />
  }
}
