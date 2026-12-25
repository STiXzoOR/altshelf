'use client'

import * as React from 'react'
import { Link } from '@/i18n/navigation'
import { isPublishers } from '@/i18n/offered'

/**
 * This page in another language, with what the reader searched for or filtered.
 *
 * The query is read when the reader reaches the link and not while the page renders: every page is one static file for
 * all its queries, and reading the address there would end that. Until then, and without a script, it leads to the page
 * alone.
 *
 * From a publisher's page a crawler is asked not to follow it. The English address stands for all six, and every page has
 * these links in its markup, so each app would lead to five copies of itself (ADR 0050).
 */
interface LocaleLinkProps extends React.ComponentProps<typeof Link> {
  href: string
}

export function LocaleLink(props: LocaleLinkProps) {
  const [query, setQuery] = React.useState('')
  const read = () => setQuery(window.location.search)

  return (
    <Link
      {...props}
      {...(isPublishers(props.href) ? { rel: 'nofollow' } : {})}
      href={`${props.href}${query}`}
      prefetch={false}
      onPointerEnter={read}
      onPointerDown={read}
      onFocus={read}
    />
  )
}
