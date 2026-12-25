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
import { Shelf, type ShelfWords } from '@/components/storefront/shelf'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * Preview: a publisher's screenshots on one shelf, an iPhone's and then an iPad's, each in its own shape.
 *
 * A tall one is as high as the shelf, and a wide one has a width of its own. The shape is on the tile, so it holds its
 * place before the picture comes, and where the feed gave no size it is a phone's until then. The pictures go through `next/image`, asked for at the width they are drawn at, because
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
  shelfWords: ShelfWords
  /** The app is mature: each is blurred until the reader lifts it. */
  sensitive?: boolean | undefined
  revealLabel: string
}

/** How high the shelf is, and how wide a wide picture is, on a desktop and elsewhere. */
const HEIGHT = { desktop: 500, touch: 433 }
const WIDTH = { desktop: 560, touch: 480 }

const TALL = 'h-[min(433px,58dvh)] w-auto desktop:h-125'
const WIDE = 'h-auto w-[min(80vw,480px)] desktop:w-140'

/** No wider than the screen, which a picture as wide as it is tall would be at that height. */
const FITS = 'max-w-[calc(100vw-2*var(--gutter))]'

interface Shape {
  width: number
  height: number
}

/** What a picture is taken for until it comes: most feeds give no sizes, and most pictures are of a phone. */
const PHONE: Shape = { width: 9, height: 19.5 }

const isWide = (shape: Shape): boolean => shape.width >= shape.height

/** An iPad's after an iPhone's. A feed that did not say which is taken to mean an iPhone. */
const byDevice = (left: Screenshot, right: Screenshot): number =>
  Number(left.device === 'ipad') - Number(right.device === 'ipad')

/**
 * `min()` rather than a query for a wide one on a phone. `next/image` reads a bare `vw` and offers other files for it, so a
 * picture that turned out wide would be asked for again, and one that the optimiser had refused would fail for good.
 */
function sizesOf(shape: Shape): string {
  if (isWide(shape)) {
    return `${DESKTOP_QUERY} ${WIDTH.desktop}px, min(80vw, ${WIDTH.touch}px)`
  }
  const widthAt = (tall: number): number => Math.ceil((tall * shape.width) / shape.height)

  return `${DESKTOP_QUERY} ${widthAt(HEIGHT.desktop)}px, ${widthAt(HEIGHT.touch)}px`
}

interface TileProps {
  shot: Screenshot
  name: string | undefined
  /** What it is taken for until it comes. */
  guess: Shape
  onSeen: (shape: Shape) => void
  onOpen: () => void
}

/**
 * One picture in its shape: the one the feed gives, else a guess until the picture says otherwise.
 *
 * Its name is on the button. Words on the image would be painted in the box until it comes, and where it never does.
 */
function Tile(props: TileProps) {
  const shot = props.shot
  const [seen, setSeen] = React.useState<Shape>()
  const stated =
    shot.width === undefined || shot.height === undefined ? undefined : { width: shot.width, height: shot.height }
  const shape = stated ?? seen ?? props.guess

  return (
    <Button
      data-slot='screenshot'
      variant='ghost'
      aria-label={props.name}
      onClick={props.onOpen}
      style={{ aspectRatio: `${shape.width} / ${shape.height}` }}
      className={cn(
        'relative block min-w-32 overflow-hidden rounded-2xl bg-muted p-0 after:absolute after:inset-0 after:rounded-2xl after:artwork-stroke',
        FITS,
        isWide(shape) ? WIDE : TALL
      )}
    >
      <Image
        data-slot='screenshot-image'
        src={shot.url}
        alt=''
        fill
        sizes={sizesOf(shape)}
        loading='lazy'
        decoding='async'
        unoptimized={!isOptimisableImage(shot.url)}
        // A retry, or the mark of a failure, before this has hydrated.
        suppressHydrationWarning
        // Told of one that had come before this hydrated too.
        onLoad={(event) => {
          const image = event.currentTarget
          if (stated === undefined && seen === undefined && image.naturalWidth > 0) {
            const own = { width: image.naturalWidth, height: image.naturalHeight }
            setSeen(own)
            props.onSeen(own)
          }
        }}
        className='object-cover'
      />
    </Button>
  )
}

export function Screenshots(props: ScreenshotsProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  /** The one opened last. It stays when the lightbox is told to close, which takes a moment in which it is still seen. */
  const [opened, setOpened] = React.useState<number>()
  const [lifted, setLifted] = React.useState<readonly number[]>([])
  // An app's pictures are mostly alike, and those off the screen do not come until they are scrolled to: left as a phone's
  // they would hold a shelf of wide ones open at a phone's height.
  const [guess, setGuess] = React.useState<Shape>()
  const isSensitive = props.sensitive === true
  const shots = props.screenshots.toSorted(byDevice)

  if (shots.length === 0) {
    return null
  }

  const lift = (index: number) => setLifted((before) => [...before, index])
  const tile = (shot: Screenshot, index: number) => (
    <Tile
      shot={shot}
      name={props.names[index]}
      guess={guess ?? PHONE}
      onSeen={(shape) => setGuess((before) => before ?? shape)}
      onOpen={() => {
        setOpened(index)
        setIsOpen(true)
      }}
    />
  )

  return (
    <section data-slot='screenshots' aria-label={props.title} className='not-has-[img:not([data-broken])]:hidden'>
      <SectionHeader title={props.title} level={2} />
      <Shelf label={props.title} words={props.shelfWords}>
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
                isLifted={lifted.includes(index)}
                onReveal={() => lift(index)}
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
        open={isOpen}
        onOpenChange={setIsOpen}
        src={opened === undefined ? '' : (shots[opened]?.url ?? '')}
        alt={opened === undefined ? '' : (props.names[opened] ?? '')}
        closeLabel={props.closeLabel}
        revealLabel={isSensitive ? props.revealLabel : undefined}
        isLifted={opened !== undefined && lifted.includes(opened)}
        onReveal={() => {
          if (opened !== undefined) {
            lift(opened)
          }
        }}
      />
    </section>
  )
}
