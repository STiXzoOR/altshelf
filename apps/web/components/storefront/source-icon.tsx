import Image from 'next/image'
import type { SourceView } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'

/** The broken-image cover `app-icon` explains: the ground and the initial, drawn only while the image is broken. */
const BROKEN_IMAGE =
  'before:absolute before:inset-0 before:bg-muted after:absolute after:inset-0 after:grid after:place-items-center after:text-base after:font-semibold after:text-muted-foreground after:content-[attr(data-initial)]'

/**
 * A source's mark: round, where an app's icon is a squircle. The shape is the difference between a publisher and
 * an app at a glance, which is the one thing a directory row has to get right.
 *
 * Same two fallbacks as `app-icon`, for the same reasons — the initial underneath, and no request at all for a URL
 * the indexer has already marked unreachable.
 */
interface SourceIconProps {
  source: SourceView
  className?: string | undefined
}

export function SourceIcon(props: SourceIconProps) {
  const source = props.source
  // Narrowed to a value rather than a boolean, so the element below needs no non-null assertion.
  const artwork = source.iconHealthy === false || source.iconUrl === '' ? undefined : source.iconUrl
  const initial = [...source.name][0]?.toUpperCase() ?? ''

  return (
    <span
      data-slot='source-icon'
      className={cn(
        'relative grid size-full place-items-center overflow-hidden rounded-full bg-muted',
        props.className
      )}
    >
      <span
        aria-hidden='true'
        data-slot='source-icon-fallback'
        className='text-base font-semibold text-muted-foreground'
      >
        {initial}
      </span>
      {artwork === undefined ? null : (
        <Image
          data-slot='source-icon-image'
          data-initial={initial}
          src={artwork}
          alt=''
          fill
          sizes='48px'
          unoptimized={!isOptimisableImage(artwork)}
          className={cn('object-cover', BROKEN_IMAGE)}
        />
      )}
    </span>
  )
}
