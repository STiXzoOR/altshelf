import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@altshelf/ui/components/button'
import { SettingsSheet } from '@/components/storefront/settings-sheet'

/** What a phone gets instead of a footer and a sidebar. */
const meta: Meta<typeof SettingsSheet> = {
  title: 'Storefront/Settings sheet',
  component: SettingsSheet
}

export default meta
type Story = StoryObj<typeof SettingsSheet>

const APPEARANCE = {
  label: 'Appearance',
  options: [
    { value: 'system' as const, label: 'System' },
    { value: 'light' as const, label: 'Light' },
    { value: 'dark' as const, label: 'Dark' }
  ]
}

const NOTE =
  'AltStore PAL installs notarized apps in the EU, Japan and Brazil. AltStore Classic and SideStore sideload apps everywhere.'

export const Default: Story = {
  render: () => {
    const [open, setOpen] = React.useState(false)

    return (
      <>
        <Button onClick={() => setOpen(true)}>Open settings</Button>
        <SettingsSheet
          open={open}
          onOpenChange={setOpen}
          title='Settings'
          appearance={APPEARANCE}
          note={NOTE}
          aboutHeading='About'
          links={[
            { href: 'https://example.invalid', label: 'Website' },
            { href: 'https://example.invalid/source.json', label: 'Source feed' }
          ]}
        />
      </>
    )
  }
}

/** A source that published no links: no About section rather than an empty one. */
export const WithoutLinks: Story = {
  render: () => {
    const [open, setOpen] = React.useState(false)

    return (
      <>
        <Button onClick={() => setOpen(true)}>Open settings</Button>
        <SettingsSheet open={open} onOpenChange={setOpen} title='Settings' appearance={APPEARANCE} note={NOTE} />
      </>
    )
  }
}
