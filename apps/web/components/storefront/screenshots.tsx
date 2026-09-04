'use client'

import * as React from 'react'
import Image from 'next/image'
import { SmartPhone01Icon, Tablet01Icon } from '@hugeicons/core-free-icons'
import type { Screenshot } from '@altshelf/constants/catalog'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@altshelf/ui/components/tabs'
import { cva } from '@altshelf/ui/lib/utils'
import { Lightbox } from '@/components/storefront/lightbox'
import { Shelf } from '@/components/storefront/shelf'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * A publisher's screenshots, one strip per device family.
 *
 * The tabs are Base UI's, which is the point of the rewrite: the Astro version hand-wrote about twenty-five lines
 * of `keydown` handling to move between two tabs, and still supported neither `Home` nor `End` nor roving focus.
 * A primitive that owns the keyboard is a primitive that owns it correctly on the next screen too.
 *
 * With one device family there is no tablist at all. A tablist with a single tab is a control that chooses
 * between one thing.
 *
 * The shots go through `next/image` for the same reason the artwork does: a publisher's screenshot is a
 * full-resolution phone capture, and a page with eight of them served untouched is several megabytes for a strip
 * a reader scrolls past. Measured on a preview before this changed: 3.4 MB of images and a twenty-second largest
 * contentful paint on one app page. A host the registry does not know still renders, `unoptimized`, because a
 * publisher may serve artwork from a CDN their feed never names.
 */
type Device = 'iphone' | 'ipad'

interface ScreenshotImageProps {
  shot: Screenshot
  alt: string
  sizes: string
}

/** §19.3: the corner grows with the shot, 12 px on a phone and 20 from `lg`. */
const SHOT_CLASS = 'w-full rounded-xl bg-muted object-cover ring-1 ring-border/50 lg:rounded-2xl'

/**
 * One shot, resized where the feed said how big it is.
 *
 * `next/image` needs both dimensions to reserve the space, and a feed that gave neither leaves it nothing to
 * reserve — so that case stays a plain element rather than guessing at an aspect ratio and shifting the page when
 * the real one arrives.
 */
function ScreenshotImage(props: ScreenshotImageProps) {
  const shot = props.shot

  if (shot.width === undefined || shot.height === undefined) {
    // eslint-disable-next-line @next/next/no-img-element -- no dimensions to give `next/image`; see above.
    return (
      <img
        data-slot='screenshot-image'
        src={shot.url}
        alt={props.alt}
        loading='lazy'
        decoding='async'
        className={SHOT_CLASS}
      />
    )
  }

  return (
    <Image
      data-slot='screenshot-image'
      src={shot.url}
      width={shot.width}
      height={shot.height}
      sizes={props.sizes}
      alt={props.alt}
      loading='lazy'
      decoding='async'
      unoptimized={!isOptimisableImage(shot.url)}
      className={SHOT_CLASS}
    />
  )
}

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

/** §19.3: a phone shot is 144 px on a phone and 256 from `lg`, as the App Store paints them; a tablet shot wider. */
const SIZES = { iphone: '(min-width: 64rem) 256px, 144px', ipad: '(min-width: 64rem) 384px, 224px' } as const

/** A tile is a button whose content is the whole target, so it drops the control height and the padding. */
const shotVariants = cva('h-auto shrink-0 snap-start rounded-xl p-0 lg:rounded-2xl', {
  variants: { device: { iphone: 'w-36 lg:w-64', ipad: 'w-56 lg:w-96' } },
  defaultVariants: { device: 'iphone' }
})

/** The glyph beside each device's name in the line under the strip. */
const DEVICE_ICONS = { iphone: SmartPhone01Icon, ipad: Tablet01Icon } as const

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
              <ScreenshotImage shot={shot} alt={alt} sizes={SIZES[group.device]} />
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

      {/* The line under the strip, as the App Store draws it: the devices the shots are for, glyph and name. */}
      <p
        data-slot='screenshots-devices'
        className='mt-3 flex items-center gap-2 border-b border-border/60 pb-3 text-sm text-muted-foreground'
      >
        <span aria-hidden='true' className='flex items-center gap-1'>
          {groups.map((group) => (
            <Icon key={group.device} icon={DEVICE_ICONS[group.device]} size={16} strokeWidth={1.75} />
          ))}
        </span>
        <span>{groups.map((group) => group.label).join(', ')}</span>
      </p>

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
