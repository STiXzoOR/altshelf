import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, PROVENANCE, STIX } from '@altshelf/constants/test-support/catalog'
import { Button } from '@altshelf/ui/components/button'
import { AppIcon } from '@/components/storefront/app-icon'
import { CopyLinkButton } from '@/components/storefront/copy-link-button'
import { Hero } from '@/components/storefront/hero'
import { SourceIcon } from '@/components/storefront/source-icon'

/**
 * The product header at the three sizes. A phone stacks the icon over centred words, with Back and the link in its corners;
 * an iPad and a desktop lay the icon beside them. The field is the icon itself, blurred.
 */
const meta: Meta<typeof Hero> = {
  title: 'Storefront/Hero',
  component: Hero,
  parameters: { layout: 'fullscreen' },
  args: {
    variant: 'app',
    title: DELTA.app.name,
    subtitle: DELTA.app.subtitle,
    meta: 'AltStore · Riley Testut',
    tint: DELTA.app.tint,
    art: DELTA.app.iconUrl,
    back: { href: '/apps', label: 'Back' },
    icon: <AppIcon app={DELTA.app} size='hero' />,
    actions: (
      <Button variant='glass' size='pill' className='h-9 min-w-22 text-title-3 desktop:h-9'>
        Get
      </Button>
    ),
    share: (
      <CopyLinkButton
        url='https://altshelf.app/apps/com.rileytestut.Delta'
        label='Copy link'
        copiedLabel='Link copied'
      />
    )
  }
}

export default meta
type Story = StoryObj<typeof Hero>

/** An app: its icon, blurred, is the field behind the words. */
export const AnApp: Story = {}

/** A pale tint: `tintPair` darkens the ground until white reads on it. */
export const APaleTint: Story = {
  args: {
    title: PROVENANCE.app.name,
    subtitle: PROVENANCE.app.subtitle,
    tint: PROVENANCE.app.tint,
    art: PROVENANCE.app.iconUrl,
    icon: <AppIcon app={PROVENANCE.app} size='hero' />
  }
}

/** Mature artwork paints nothing on the header; the icon in front keeps its blur and its control. */
export const Sensitive: Story = {
  args: { sensitive: true, icon: <AppIcon app={{ ...DELTA.app, sensitive: true }} size='hero' /> }
}

/** A source: its icon's field with its apps' colours over it from the corners, Add and the link. */
export const ASource: Story = {
  args: {
    variant: 'source',
    title: STIX.name,
    subtitle: 'Hand-picked apps for AltStore PAL and AltStore Classic',
    meta: 'Developer · Online',
    tint: 'oklch(0.35 0.08 260)',
    art: STIX.iconUrl,
    icon: <SourceIcon source={STIX} size='hero' className='size-32 tablet:size-40 desktop:size-48.5' />,
    actions: (
      <Button variant='glass' size='pill' className='h-9 min-w-22 text-title-3 desktop:h-9'>
        Add to AltStore
      </Button>
    ),
    share: (
      <CopyLinkButton
        url='https://altshelf.app/apps/com.rileytestut.Delta'
        label='Copy link'
        copiedLabel='Link copied'
      />
    ),
    back: { href: '/sources', label: 'Back' },
    colours: ['oklch(0.45 0.16 280)', 'oklch(0.6 0.17 25)', 'oklch(0.55 0.12 160)', 'oklch(0.7 0.15 75)']
  }
}

/** No tint and no artwork: the key colour is the hero, which is AltShelf's own. */
export const NothingFromThePublisher: Story = {
  args: { tint: undefined, art: undefined, subtitle: undefined, meta: undefined }
}
