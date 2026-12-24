'use client'

import * as React from 'react'
import Image from 'next/image'
import type { Screenshot } from '@altshelf/constants/catalog'
import { Button } from '@altshelf/ui/components/button'
import { DESKTOP_QUERY } from '@altshelf/ui/lib/device-class'
import { cn } from '@altshelf/ui/lib/utils'
import { Lightbox } from '@/components/storefront/lightbox'
import { SectionHeader } from '@/components/storefront/section-header'
import { Sensitive } from '@/components/storefront/sensitive'
import { Shelf } from '@/components/storefront/shelf'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * Preview: a publisher's screenshots on one shelf, an iPhone's and then an iPad's, each in its own shape.
 *
 * A tall one is as high as the shelf, and a wide one has a width of its own. The shape is on the tile, so it holds its
 * place before the picture comes. The pictures go through `next/image`, asked for at the width they are drawn at, because
 * a publisher's are full captures; one from a host the optimiser does not know is sent as published.
 *
 * One that fails is marked `data-broken` by `deferred-images`, and leaves the shelf. When every one has, the section
 * goes. No script of this component's decides it.
 */
interface ScreenshotsProps {
  screenshots: readonly Screenshot[]
  title: string
  /** What each is called, by its place on the shelf, so a reader gets words rather than a row of blank images. */
  names: readonly string[]
  closeLabel: string
  /** The app is mature: each is blurred until the reader lifts it. */
  sensitive?: boolean | undefined
  revealLabel: string
}

/** How high the shelf is, and how wide a wide picture is, on a desktop and elsewhere. */
const HEIGHT = { desktop: 500, touch: 433 }
const WIDTH = { desktop: 560, touch: 480 }

const TALL = 'h-[min(433px,58dvh)] w-auto desktop:h-125'
const WIDE = 'h-auto w-[min(80vw,480px)] desktop:w-140'

const isWide = (shot: Screenshot): boolean => (shot.width ?? 0) >= (shot.height ?? 1)

/** An iPad's after an iPhone's. A feed that did not say which is taken to mean an iPhone. */
const byDevice = (left: Screenshot, right: Screenshot): number =>
  Number(left.device === 'ipad') - Number(right.device === 'ipad')

function sizesOf(width: number, height: number): string {
  if (width >= height) {
    return `${DESKTOP_QUERY} ${WIDTH.desktop}px, (width >= 600px) ${WIDTH.touch}px, 80vw`
  }
  const widthAt = (tall: number): number => Math.ceil((tall * width) / height)

  return `${DESKTOP_QUERY} ${widthAt(HEIGHT.desktop)}px, ${widthAt(HEIGHT.touch)}px`
}

interface PictureProps {
  shot: Screenshot
}

/** Its name is on the button around it. Words here would be painted in the box until it comes, and where it never does. */
function Picture(props: PictureProps) {
  const shot = props.shot
  const shared = {
    'data-slot': 'screenshot-image',
    src: shot.url,
    alt: '',
    loading: 'lazy',
    decoding: 'async',
    // A retry, or the mark of a failure, before this has hydrated.
    suppressHydrationWarning: true
  } as const

  // Without its size there is no place to keep for it, and no shape to guess at.
  return shot.width === undefined || shot.height === undefined ? (
    // eslint-disable-next-line @next/next/no-img-element -- `next/image` needs both dimensions; see above.
    <img {...shared} className='h-full w-auto object-cover' />
  ) : (
    <Image
      {...shared}
      width={shot.width}
      height={shot.height}
      sizes={sizesOf(shot.width, shot.height)}
      unoptimized={!isOptimisableImage(shot.url)}
      className='size-full object-cover'
    />
  )
}

export function Screenshots(props: ScreenshotsProps) {
  const [opened, setOpened] = React.useState<number>()
  const [lifted, setLifted] = React.useState<readonly number[]>([])
  const isSensitive = props.sensitive === true
  const shots = props.screenshots.toSorted(byDevice)

  if (shots.length === 0) {
    return null
  }

  const tile = (shot: Screenshot, index: number) => (
    <Button
      data-slot='screenshot'
      variant='ghost'
      aria-label={props.names[index]}
      onClick={() => setOpened(index)}
      {...(shot.width === undefined || shot.height === undefined
        ? {}
        : { style: { aspectRatio: `${shot.width} / ${shot.height}` } })}
      className={cn(
        'relative block min-w-32 overflow-hidden rounded-2xl bg-muted p-0 after:absolute after:inset-0 after:rounded-2xl after:artwork-stroke',
        isWide(shot) ? WIDE : TALL
      )}
    >
      <Picture shot={shot} />
    </Button>
  )

  return (
    <section data-slot='screenshots' aria-label={props.title} className='not-has-[img:not([data-broken])]:hidden'>
      <SectionHeader title={props.title} level={2} />
      <Shelf label={props.title}>
        {shots.map((shot, index) => (
          <div
            // Two of a feed's can have one address.
            key={`${index}-${shot.url}`}
            data-slot='screenshot-item'
            className='shrink-0 self-start has-[img[data-broken]]:hidden'
          >
            {isSensitive ? (
              <Sensitive
                revealLabel={props.revealLabel}
                labelled
                onReveal={() => setLifted((before) => [...before, index])}
                className='rounded-2xl'
              >
                {tile(shot, index)}
              </Sensitive>
            ) : (
              tile(shot, index)
            )}
          </div>
        ))}
      </Shelf>

      <Lightbox
        open={opened !== undefined}
        onOpenChange={(next) => {
          if (!next) {
            setOpened(undefined)
          }
        }}
        src={opened === undefined ? '' : (shots[opened]?.url ?? '')}
        alt={opened === undefined ? '' : (props.names[opened] ?? '')}
        closeLabel={props.closeLabel}
        revealLabel={isSensitive && opened !== undefined && !lifted.includes(opened) ? props.revealLabel : undefined}
      />
    </section>
  )
}
