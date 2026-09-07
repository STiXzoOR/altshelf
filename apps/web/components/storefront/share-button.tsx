'use client'

import { Share01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { useCopy } from '@/hooks/use-copy'
import { useShare } from '@/hooks/use-share'

/**
 * Share, on a hero and beside a title (§19.6).
 *
 * The platform's share sheet where there is one — phones, Safari — and the clipboard where there is not, with a
 * word in a live region so a reader who cannot see the toast knows the link went somewhere. `use-share` and
 * `use-copy` own the two capabilities and their acknowledgements; this decides which to reach for.
 *
 * The word is `sr-only` below `lg`: a phone's hero has room for an icon beside Get and not for a second pill of
 * text, and `apps.apple.com` shows the word from its desktop layout. The accessible name is the same at every
 * width. On a tinted ground it is the App Store's `transparent-on-light` pill — black at a quarter (2026-09-07), the
 * secondary control every expanded-media card carries — and on the page it is the outline.
 */
interface ShareButtonProps {
  url: string
  /** What the share sheet calls the thing. */
  title: string
  /** The control's words. */
  label: string
  /** What the live region says once the link is on the clipboard. */
  copiedLabel: string
  /** `tint` on a hero's tinted ground, where the pill is glass; `outline` on the page. */
  tone?: 'tint' | 'outline'
  className?: string | undefined
}

export function ShareButton(props: ShareButtonProps) {
  const sharing = useShare()
  const clipboard = useCopy()

  async function share(): Promise<void> {
    if (sharing.supported) {
      await sharing.share({ title: props.title, url: props.url })
      return
    }
    await clipboard.copy(props.url)
  }

  return (
    <>
      <Button
        data-slot='share-button'
        variant={props.tone === 'tint' ? 'dark' : 'outline'}
        size='sm'
        onClick={() => void share()}
        className={cn(props.className)}
      >
        <Icon icon={Share01Icon} size={16} strokeWidth={2} />
        <span data-slot='share-button-label' className='sr-only lg:not-sr-only'>
          {props.label}
        </span>
      </Button>
      <span data-slot='share-button-status' role='status' aria-live='polite' className='sr-only'>
        {clipboard.copied ? props.copiedLabel : ''}
      </span>
    </>
  )
}
