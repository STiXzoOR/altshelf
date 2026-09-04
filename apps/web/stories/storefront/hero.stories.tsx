import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, DELTA_BETA, PROVENANCE, STIX } from '@altshelf/constants/test-support/catalog'
import { Button } from '@altshelf/ui/components/button'
import { AppIcon } from '@/components/storefront/app-icon'
import { Hero } from '@/components/storefront/hero'
import { Ribbon } from '@/components/storefront/ribbon'
import { ShareButton } from '@/components/storefront/share-button'
import { SourceIcon } from '@/components/storefront/source-icon'

/**
 * The product hero at the three sizes. Switch the viewport: a phone stacks the icon row over the actions, a desktop
 * puts the icon beside the words at `min-h-72`. The ground is the publisher's colour through the tint pair, and the
 * artwork is blurred over it.
 */
const meta: Meta<typeof Hero> = {
  title: 'Storefront/Hero',
  component: Hero,
  parameters: { layout: 'fullscreen' },
  args: {
    variant: 'app',
    title: DELTA.app.name,
    subtitle: DELTA.app.subtitle,
    meta: 'Free · AltStore · SideStore · 3 sources',
    tint: DELTA.app.tint,
    art: DELTA.app.screenshots?.[0]?.url,
    icon: <AppIcon app={DELTA.app} size='hero' />,
    actions: (
      <>
        <Button variant='tint' size='sm'>
          Get
        </Button>
        <ShareButton
          tone='tint'
          url='https://altshelf.app/apps/com.rileytestut.Delta'
          title='Delta'
          label='Share'
          copiedLabel='Link copied'
        />
      </>
    )
  }
}

export default meta
type Story = StoryObj<typeof Hero>

/** An app with screenshots: the first one, blurred, is the wash behind the words. */
export const AnApp: Story = {}

/** An app with only an icon and a pale tint: `tintPair` darkens the ground until white reads on it. */
export const OnlyAnIcon: Story = {
  args: {
    title: PROVENANCE.app.name,
    subtitle: PROVENANCE.app.subtitle,
    tint: PROVENANCE.app.tint,
    art: PROVENANCE.app.iconUrl,
    icon: <AppIcon app={PROVENANCE.app} size='hero' />
  }
}

/** A pre-release build says so beside its name. */
export const ABeta: Story = {
  args: { badge: 'Beta', icon: <AppIcon app={DELTA_BETA.app} size='hero' /> }
}

/** Artwork from a flagged source, blurred until the reader lifts it. Toggle `html[data-nsfw]` to see the control. */
export const Sensitive: Story = {
  args: { sensitive: true, revealLabel: 'Show this artwork' }
}

/** A source: the round tile, the trust and health as the meta line, Add and Share, and the ribbon inside the hero. */
export const ASource: Story = {
  args: {
    variant: 'source',
    title: STIX.name,
    subtitle: 'Hand-picked apps for AltStore PAL and AltStore Classic',
    meta: 'Developer · Online',
    tint: 'oklch(0.35 0.08 260)',
    art: STIX.iconUrl,
    icon: <SourceIcon source={STIX} />,
    actions: (
      <>
        <Button variant='tint' size='sm'>
          Add to AltStore
        </Button>
        <ShareButton
          tone='tint'
          url='https://altshelf.app/sources/stix'
          title='STiX Apps'
          label='Share'
          copiedLabel='Link copied'
        />
      </>
    ),
    ribbon: (
      <Ribbon
        onTint
        items={[
          { label: 'Apps', value: '42', sub: 'in this source' },
          { label: 'PAL', value: '12', sub: 'notarised' },
          { label: 'Sideload', value: '30', sub: 'Classic · SideStore' },
          { label: 'News', value: '2', sub: 'posts' },
          { label: 'Updated', value: '2 Sept', sub: '2026' }
        ]}
      />
    )
  }
}

/** No tint and no artwork: the key colour is the hero, which is AltShelf's own. */
export const NothingFromThePublisher: Story = {
  args: { tint: undefined, art: undefined, subtitle: undefined, meta: undefined }
}
