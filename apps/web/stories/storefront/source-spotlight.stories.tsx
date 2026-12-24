import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import {
  CLIP,
  DELTA,
  DELTA_BETA,
  DOLPHIN,
  LABEL_WORDS,
  PROVENANCE,
  STIX
} from '@altshelf/constants/test-support/catalog'
import { GetButton } from '@/components/storefront/get-flow'
import { SourceSpotlight } from '@/components/storefront/source-spotlight'

const meta: Meta<typeof SourceSpotlight> = {
  title: 'Storefront/Source spotlight',
  component: SourceSpotlight,
  parameters: { layout: 'padded' },
  args: {
    source: STIX,
    href: '/sources/stix',
    headerUrl: 'https://raw.githubusercontent.com/example/altsource/main/header.png',
    tint: 'oklch(0.55 0.15 250)',
    line: 'A small source, kept current. Everything here is published by its own developer.',
    eyebrow: 'Source spotlight',
    listings: [DELTA, CLIP, DOLPHIN, DELTA_BETA, PROVENANCE],
    addButton: <GetButton target={{ kind: 'source', slug: 'stix', name: 'STiX Apps' }} label='Add' tone='clear' />,
    getLabel: 'Get',
    hrefFor: (bundleId) => `/apps/${bundleId}`,
    labelWords: LABEL_WORDS
  }
}

export default meta
type Story = StoryObj<typeof SourceSpotlight>

export const Default: Story = {}

/** One app, no words of its own and a pale colour, which is darkened until white reads on it. */
export const Thin: Story = { args: { listings: [CLIP], line: undefined, tint: 'oklch(0.95 0.15 100)' } }
