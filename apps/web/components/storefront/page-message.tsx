import type * as React from 'react'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { cn } from '@altshelf/ui/lib/utils'
import { PAGE_TITLE_INSET } from '@/components/storefront/page-title'

/**
 * A page that is not the one a reader wanted: an address nobody has, or a page that could not be read. It is the mark,
 * what happened as the page's title, at most a sentence more, and the ways on.
 */
interface PageMessageProps {
  title: string
  body?: string | undefined
  /** The ways on: links or a button. */
  children: React.ReactNode
}

export function PageMessage(props: PageMessageProps) {
  return (
    <div
      data-slot='page-message'
      className={cn('mx-auto flex max-w-(--measure) flex-col items-start gap-3 pt-12 pb-8', PAGE_TITLE_INSET)}
    >
      <LogoMark size={64} className='mb-2' />
      <h1 data-slot='page-message-title' className='text-large-title font-bold text-balance'>
        {props.title}
      </h1>
      {props.body === undefined ? null : (
        <p data-slot='page-message-body' className='max-w-[52ch] text-body text-muted-foreground'>
          {props.body}
        </p>
      )}
      <div data-slot='page-message-actions' className='flex flex-wrap gap-2.5 pt-2'>
        {props.children}
      </div>
    </div>
  )
}
