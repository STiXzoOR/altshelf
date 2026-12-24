'use client'

import * as React from 'react'
import Image from 'next/image'
import { cn } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * A picture that covers its box, and leaves the box's own ground when it fails.
 *
 * `deferred-images` hides a failed picture from outside React; this takes it out of the tree, so what was laid out
 * around it can tell that it has gone. That one listens first and retries once with the file as published, so an error
 * on a picture it has only just retried is not the end of it.
 */
interface ArtImageProps {
  src: string
  /** What the picture is painted at, which decides what is fetched. */
  sizes: string
  /** The page's largest paint above the fold: fetched first, and not lazily. */
  priority?: boolean | undefined
  slot?: string | undefined
  className?: string | undefined
}

export function ArtImage(props: ArtImageProps) {
  const [failed, setFailed] = React.useState<string>()
  if (failed === props.src) {
    return null
  }
  const isFirst = props.priority === true

  return (
    <Image
      data-slot={props.slot ?? 'art-image'}
      src={props.src}
      alt=''
      fill
      sizes={props.sizes}
      priority={isFirst}
      fetchPriority={isFirst ? 'high' : undefined}
      unoptimized={!isOptimisableImage(props.src)}
      // The retry may give the picture another address before the streamed tree around it has hydrated.
      suppressHydrationWarning
      onError={(event) => {
        const marks = event.currentTarget.dataset
        if (marks['retried'] === undefined || marks['broken'] !== undefined) {
          setFailed(props.src)
        }
      }}
      className={cn('data-broken:invisible', props.className)}
    />
  )
}
