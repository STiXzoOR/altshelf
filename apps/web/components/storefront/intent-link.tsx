'use client'

import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'

/**
 * Where the last link that keeps the focus led. The page it leads to draws the link anew, so this outlives the link that
 * was pressed.
 */
let pressed: string | undefined

/**
 * A link to a page the reader may never open: every card, row and tile.
 *
 * `Link` prefetches what scrolls into view, and one look at Today asked for seventy pages to open one of them. This one
 * asks when a pointer, the focus or a finger reaches it, which is still a moment before the click. The tab bar and the
 * sidebar's own destinations keep `Link`: they are few, and the reader's next page is usually one of them.
 *
 * Not for a link with a `locale`: `next-intl`'s prefetch would set the language cookie before the reader chose anything.
 */
type IntentLinkProps = Omit<React.ComponentProps<typeof Link>, 'href' | 'locale' | 'prefetch'> & {
  href: string
  /**
   * For one of a few links that every page they lead to shows again, as a list's orders are: the new page's copy takes
   * the focus back, where a reader on a keyboard would be sent to the top by every choice.
   */
  keepsFocus?: boolean
  /** What a pointer, the focus or a finger asks for, instead of the page. For a press that may not lead there. */
  onIntent?: (() => void) | undefined
}

export function IntentLink({ keepsFocus = false, onIntent, ...props }: IntentLinkProps) {
  const linkRef = React.useRef<HTMLAnchorElement>(null)
  const isHere = keepsFocus && props['aria-current'] === 'page'
  const router = useRouter()
  /** Where it last prefetched. A pointer that enters also focuses and touches, and each says the same thing. */
  const prefetched = React.useRef<string>(null)

  React.useEffect(() => {
    if (!isHere) {
      return
    }
    if (pressed === props.href) {
      linkRef.current?.focus({ preventScroll: true })
    }
    pressed = undefined
  }, [isHere, props.href])

  const prefetch = () => {
    if (onIntent !== undefined) {
      onIntent()
      return
    }
    if (prefetched.current !== props.href) {
      prefetched.current = props.href
      router.prefetch(props.href)
    }
  }

  return (
    <Link
      {...props}
      {...(keepsFocus ? { ref: linkRef } : {})}
      prefetch={false}
      onClick={(event) => {
        props.onClick?.(event)
        const isForAnotherTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
        // The page the reader is on does not change, so nothing would come to forget the press.
        pressed = keepsFocus && !isHere && !isForAnotherTab ? props.href : undefined
      }}
      onPointerEnter={(event) => {
        props.onPointerEnter?.(event)
        prefetch()
      }}
      onFocus={(event) => {
        props.onFocus?.(event)
        prefetch()
      }}
      onTouchStart={(event) => {
        props.onTouchStart?.(event)
        prefetch()
      }}
    />
  )
}
