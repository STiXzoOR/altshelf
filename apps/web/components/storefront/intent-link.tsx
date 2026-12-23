'use client'

import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'

/**
 * A link to a page the reader may never open: every card, row and tile.
 *
 * `Link` prefetches what scrolls into view, and one look at Today asked for seventy pages to open one of them. This one
 * asks when a pointer, the focus or a finger reaches it, which is still a moment before the click. The tab bar and the
 * sidebar's own destinations keep `Link`: they are few, and the reader's next page is usually one of them.
 *
 * Not for a link with a `locale`: `next-intl`'s prefetch would set the language cookie before the reader chose anything.
 */
type IntentLinkProps = Omit<React.ComponentProps<typeof Link>, 'href' | 'locale' | 'prefetch'> & { href: string }

export function IntentLink(props: IntentLinkProps) {
  const router = useRouter()
  /** Where it last prefetched. A pointer that enters also focuses and touches, and each says the same thing. */
  const prefetched = React.useRef<string>(null)

  const prefetch = () => {
    if (prefetched.current !== props.href) {
      prefetched.current = props.href
      router.prefetch(props.href)
    }
  }

  return (
    <Link
      {...props}
      prefetch={false}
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
