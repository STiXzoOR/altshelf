import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { StoreId } from '@altshelf/constants/catalog'
import { ComputerPanel, StoreChoice } from '@/components/storefront/get-panel'

const OPTIONS = [
  { store: 'pal', name: 'AltStore PAL', line: 'Adds the source, then installs' },
  { store: 'classic', name: 'AltStore Classic', line: 'Adds the source, then installs' },
  { store: 'sidestore', name: 'SideStore', line: 'Adds the source to SideStore' },
  { store: 'feather', name: 'Feather', line: 'Signs and installs it on this device' },
  { store: 'livecontainer', name: 'LiveContainer', line: 'Runs it inside LiveContainer' }
] as const

const FOOTNOTE = 'AltShelf never hosts apps. Delta comes straight from the AltStore source.'

function Choice() {
  const [store, setStore] = React.useState<StoreId>('classic')
  const [isKept, setIsKept] = React.useState(true)

  return (
    <StoreChoice
      label='Install with'
      options={OPTIONS}
      value={store}
      onValueChange={setStore}
      rememberLabel='Remember my choice'
      isKept={isKept}
      onKeptChange={setIsKept}
      openLabel={`Open in ${OPTIONS.find((option) => option.store === store)?.name}`}
      href='#'
      onOpen={() => undefined}
      footnote={FOOTNOTE}
    />
  )
}

/** What stands under the head of Get's panel: the stores on a phone and an iPad, and the ways to the phone on a desktop. */
const meta: Meta<typeof StoreChoice> = {
  title: 'Storefront/Get panel',
  component: StoreChoice,
  decorators: [
    (Story) => (
      <div className='w-90 rounded-4xl p-4 material-glass-thick'>
        <Story />
      </div>
    )
  ],
  render: () => <Choice />
}

export default meta
type Story = StoryObj<typeof StoreChoice>

export const Stores: Story = {}

export const OnAComputer: Story = {
  render: () => (
    <ComputerPanel
      codeSrc='/icon.svg'
      scanTitle='Scan with your iPhone camera'
      scanLine='It opens Delta on AltShelf, ready to Get with the installer you use.'
      file={{ href: '#', label: 'Download the app file', line: 'For AltServer or Sideloadly · 207 MB' }}
      heading='On this computer'
      copyLabel='Copy link'
      copyLine='Send it to your iPhone another way'
      address='https://altshelf.app/apps/com.rileytestut.Delta'
      onCopied={() => undefined}
      footnote={FOOTNOTE}
    />
  )
}
