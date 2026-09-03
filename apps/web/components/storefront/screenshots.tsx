'use client'

import * as React from 'react'
import type { Screenshot } from '@altshelf/constants/catalog'
import { Button } from '@altshelf/ui/components/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@altshelf/ui/components/tabs'
import { cva } from '@altshelf/ui/lib/utils'
import { Lightbox } from '@/components/storefront/lightbox'
import { Shelf } from '@/components/storefront/shelf'

/**
 * A publisher's screenshots, one strip per device family.
 *
 * The tabs are Base UI's, which is the point of the rewrite: the Astro version hand-wrote about twenty-five lines
 * of `keydown` handling to move between two tabs, and still supported neither `Home` nor `End` nor roving focus.
 * A primitive that owns the keyboard is a primitive that owns it correctly on the next screen too.
 *
 * With one device family there is no tablist at all. A tablist with a single tab is a control that chooses
 * between one thing.
 */
type Device = 'iphone' | 'ipad'

export interface ScreenshotDeviceLabels {
  iphone: string
  ipad: string
}

interface ScreenshotsProps {
  screenshots: readonly Screenshot[]
  /** Used to describe each shot, so a reader gets words rather than a row of blank images. */
  appName: string
  /** What the section is called. */
  label: string
  deviceLabels: ScreenshotDeviceLabels
  closeLabel: string
  /** How a single shot is described. Defaulted in English, because the component owns this string. */
  describeShot?: (appName: string, deviceLabel: string, position: number) => string
  className?: string
}

const DEVICES: readonly Device[] = ['iphone', 'ipad']

/** Phones show one and a half columns; a desktop shows three of a phone's or two of a tablet's. */
const SIZES = { iphone: '(min-width: 64rem) 200px, 46vw', ipad: '(min-width: 64rem) 320px, 70vw' } as const

/** A tile is a button whose content is the whole target, so it drops the control height and the padding. */
const shotVariants = cva('h-auto shrink-0 snap-start p-0', {
  variants: { device: { iphone: 'w-44 lg:w-48', ipad: 'w-72 lg:w-80' } },
  defaultVariants: { device: 'iphone' }
})

function defaultDescription(appName: string, deviceLabel: string, position: number): string {
  return `${appName} ${deviceLabel} screenshot ${position}`
}

export function Screenshots(props: ScreenshotsProps) {
  const [opened, setOpened] = React.useState<Screenshot | undefined>(undefined)
  const [openedAlt, setOpenedAlt] = React.useState('')
  const describe = props.describeShot ?? defaultDescription

  const groups = DEVICES.map((device) => ({
    device,
    label: props.deviceLabels[device],
    shots: props.screenshots.filter((shot) => (shot.device ?? 'iphone') === device)
  })).filter((group) => group.shots.length > 0)

  if (groups.length === 0) {
    return null
  }

  function strip(group: (typeof groups)[number]): React.ReactNode {
    return (
      <Shelf label={group.label}>
        {group.shots.map((shot, index) => {
          const alt = describe(props.appName, group.label, index + 1)

          return (
            <Button
              key={shot.url}
              data-slot='screenshot'
              variant='ghost'
              aria-label={alt}
              onClick={() => {
                setOpened(shot)
                setOpenedAlt(alt)
              }}
              className={shotVariants({ device: group.device })}
            >
              <img
                src={shot.url}
                width={shot.width}
                height={shot.height}
                sizes={SIZES[group.device]}
                alt={alt}
                loading='lazy'
                decoding='async'
                className='w-full rounded-xl bg-muted object-cover ring-1 ring-border/50'
              />
            </Button>
          )
        })}
      </Shelf>
    )
  }

  return (
    <section data-slot='screenshots' aria-label={props.label} className={props.className}>
      {groups.length === 1 ? (
        strip(groups[0]!)
      ) : (
        <Tabs defaultValue={groups[0]!.device}>
          <TabsList className='self-center lg:self-start'>
            {groups.map((group) => (
              <TabsTrigger key={group.device} value={group.device}>
                {group.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {groups.map((group) => (
            <TabsContent key={group.device} value={group.device}>
              {strip(group)}
            </TabsContent>
          ))}
        </Tabs>
      )}

      <Lightbox
        open={opened !== undefined}
        onOpenChange={(next) => {
          if (!next) {
            setOpened(undefined)
          }
        }}
        src={opened?.url ?? ''}
        alt={openedAlt}
        closeLabel={props.closeLabel}
      />
    </section>
  )
}
