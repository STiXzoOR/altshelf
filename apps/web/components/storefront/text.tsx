'use client'

import * as React from 'react'
import { useResizeObserver } from 'usehooks-ts'
import { Button } from '@altshelf/ui/components/button'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'

/**
 * Publisher prose: an app's description, a version's release notes.
 *
 * It is the only component that renders words we did not write, and it renders them as **text**. There is no
 * `dangerouslySetInnerHTML` here and there should never be one: a description is a third party's string, and the
 * Astro version's approach — build HTML, then allow-list the tags back — is a filter that has to be right every
 * time against an input that only has to get through once. Splitting on a URL pattern and rendering anchors as
 * React elements has nothing to escape.
 *
 * `clamp` adds a "more" control, and only when the prose actually overflows. That has to be measured, which is
 * why this is a client component; without it every short description would carry a control that does nothing.
 * `useResizeObserver` does the watching, so a column that narrows on rotation re-measures without a scroll or
 * resize listener of our own.
 */
const textVariants = cva('break-words whitespace-pre-line text-body leading-snug', {
  variants: {
    clamp: {
      none: '',
      3: 'line-clamp-3',
      5: 'line-clamp-5'
    }
  },
  defaultVariants: { clamp: 'none' }
})

interface TextProps extends VariantProps<typeof textVariants> {
  children: string
  /** The expand control's words. Required with `clamp` — §18 keeps them out of the component. */
  moreLabel?: string
  /** What there is more of, read out after those words: a page has several, and a history one for each version. */
  moreOf?: string | undefined
  /**
   * The language the publisher wrote in, when the feed said. A reader's synthesiser switches voice. Without one it is
   * marked as unknown, or it would be taken for the page's: English read out by a Greek voice.
   */
  lang?: string
  className?: string | undefined
}

/** Deliberately conservative: a scheme, a host, and anything that is not whitespace or a sentence-ending mark. */
const URL_PATTERN = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/g

function linkify(text: string): React.ReactNode[] {
  return text.split(URL_PATTERN).map((part, index) =>
    part.match(URL_PATTERN) === null ? (
      part
    ) : (
      <a
        // Positional by nature: the parts are a split of one string and two of them can be identical.
        key={`${index}-${part}`}
        href={part}
        rel='noopener noreferrer'
        className='text-primary underline underline-offset-2'
      >
        {part}
      </a>
    )
  )
}

/** Paragraphs, each without the empty lines around it. */
const paragraphsOf = (text: string): readonly string[] =>
  text
    .replaceAll(/\r\n?/g, '\n')
    .trim()
    .split(/\n(?:[^\S\n]*\n)+/)

export function Text(props: TextProps) {
  const bodyRef = React.useRef<HTMLParagraphElement>(null)
  const [isExpanded, setIsExpanded] = React.useState(false)
  const [doesOverflow, setDoesOverflow] = React.useState(false)

  function measure(): void {
    const body = bodyRef.current
    if (body !== null) {
      setDoesOverflow(body.scrollHeight > body.clientHeight + 2)
    }
  }

  React.useEffect(measure, [props.children, props.clamp])
  // usehooks-ts types `ref` as `RefObject<T>`, from before React 19 made `useRef<T>(null)` return
  // `RefObject<T | null>`. The ref is always attached below, so the cast states what is already true.
  useResizeObserver({ ref: bodyRef as React.RefObject<HTMLParagraphElement>, onResize: measure })

  const clamp = isExpanded ? 'none' : (props.clamp ?? 'none')

  return (
    <div data-slot='text' data-expanded={isExpanded ? 'true' : undefined} className={cn(props.className)}>
      {/* On the prose rather than on the wrapper: the wrapper also holds the "more" control, which is our words
          in the reader's language, and marking it as the publisher's would have a screen reader say it in the
          wrong voice. */}
      <p
        ref={bodyRef}
        data-slot='text-body'
        lang={props.lang ?? ''}
        // Takes the focus from the control, which goes when it is pressed.
        tabIndex={-1}
        className={cn(textVariants({ clamp }), 'outline-none')}
      >
        {/* An empty line between two is a margin. As a line it would count towards the clamp, and a fold that fell on one
            ended in an ellipsis alone. */}
        {paragraphsOf(props.children).map((paragraph, index) => (
          <span
            // Positional by nature, as the links in it are.
            key={`${index}-${paragraph}`}
            data-slot='text-paragraph'
            dir='auto'
            className={cn('block', index > 0 && 'mt-[1lh]')}
          >
            {linkify(paragraph)}
          </span>
        ))}
      </p>
      {clamp !== 'none' && doesOverflow && props.moreLabel !== undefined ? (
        <Button
          data-slot='text-more'
          variant='link'
          size='sm'
          onClick={() => {
            bodyRef.current?.focus({ preventScroll: true })
            setIsExpanded(true)
          }}
          className='relative mt-1 h-auto p-0 text-body font-normal after:absolute after:-inset-2'
        >
          {props.moreLabel}
          {props.moreOf === undefined ? null : (
            <>
              {' '}
              <span className='sr-only'>{props.moreOf}</span>
            </>
          )}
        </Button>
      ) : null}
    </div>
  )
}
