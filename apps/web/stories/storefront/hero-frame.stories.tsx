import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { HeroFrame } from '@/components/storefront/hero-frame'

/**
 * What `hero` paints, once its colours are worked out. The browser draws it as well, with what a row knows, for an app
 * whose page is on its way.
 */
const meta: Meta<typeof HeroFrame> = {
  title: 'Storefront/Hero frame',
  component: HeroFrame,
  parameters: { layout: 'fullscreen' },
  args: {
    variant: 'app',
    title: DELTA.app.name,
    subtitle: DELTA.app.subtitle,
    meta: DELTA.app.developer,
    art: DELTA.app.iconUrl,
    icon: <AppIcon app={DELTA.app} size='hero' />
  }
}

export default meta
type Story = StoryObj<typeof HeroFrame>

/** As a row knows it that was sent no colour. */
export const Default: Story = {}

export const InThePublishersColour: Story = {
  args: { tint: { '--tint': 'oklch(0.45 0.16 300)', '--tint-foreground': 'oklch(1 0 0)' } }
}
