import { WORDMARK } from '@altshelf/ui/brand/wordmark-path'
import { cn } from '@altshelf/ui/lib/utils'

interface WordmarkProps {
  /** Its accessible name. The word is the site's name, so it is the same in every language. */
  title?: string
  className?: string
}

/** The site's name, drawn and not typeset. It is as tall as its class says and takes the colour of the words around it. */
export function Wordmark(props: WordmarkProps) {
  return (
    <svg
      data-slot='brand-wordmark'
      role='img'
      aria-label={props.title ?? 'AltShelf'}
      viewBox={WORDMARK.viewBox}
      className={cn('h-5 w-auto shrink-0', props.className)}
    >
      <path d={WORDMARK.d} className='fill-current' />
    </svg>
  )
}
