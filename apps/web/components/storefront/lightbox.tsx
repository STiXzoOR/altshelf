'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@altshelf/ui/components/dialog'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Sensitive } from '@/components/storefront/sensitive'

/**
 * One screenshot, as large as the viewport allows.
 *
 * A centred dialog on every size, which is the one place `responsive-dialog` is deliberately not used: a drawer
 * that slides a picture halfway up a phone shows less of it than the row it was opened from. The artwork is the
 * whole content, so the shell gets out of its way — no ground, no padding, no shadow.
 *
 * The image's own description labels the dialog. A screenshot viewer titled "Screenshot" tells a reader nothing
 * they did not know when they pressed it.
 */
interface LightboxProps {
  open: boolean
  onOpenChange: (open: boolean, ...rest: unknown[]) => void
  src: string
  /** What the picture shows. It is also the dialog's name. */
  alt: string
  closeLabel: string
  /** What lifts the blur, for a picture from a mature app. */
  revealLabel?: string | undefined
  /** The reader has lifted it already, here or where it was opened from. */
  isLifted?: boolean | undefined
  onReveal?: (() => void) | undefined
  className?: string
}

export function Lightbox(props: LightboxProps) {
  const picture = (
    <img
      data-slot='lightbox-image'
      src={props.src}
      alt={props.alt}
      className='max-h-[92svh] max-w-[92vw] rounded-2xl object-contain'
    />
  )

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        data-slot='lightbox'
        showCloseButton={false}
        surface='none'
        className={cn('max-h-[92svh] w-auto max-w-[92vw] gap-0 p-0 sm:max-w-[92vw]', props.className)}
        overlayProps={{ className: 'bg-black/85' }}
      >
        <DialogTitle className='sr-only'>{props.alt}</DialogTitle>
        {/* The registry's own close button carries an English literal. This one takes its words as a prop. */}
        <DialogClose
          data-slot='lightbox-close'
          aria-label={props.closeLabel}
          render={
            <Button
              variant='ghost'
              size='icon-sm'
              // Over a picture of any colour, so nothing of it is the page's, in either scheme.
              className='absolute top-2 end-2 z-1 bg-black/60 text-white after:absolute after:-inset-1.5 hover:bg-black/75 hover:text-white focus-visible:border-white focus-visible:ring-white dark:hover:bg-black/75'
            />
          }
        >
          <Icon icon={Cancel01Icon} size={16} strokeWidth={2} />
        </DialogClose>
        {props.revealLabel === undefined ? (
          picture
        ) : (
          <Sensitive
            revealLabel={props.revealLabel}
            labelled
            isLifted={props.isLifted}
            onReveal={props.onReveal}
            className='rounded-2xl'
          >
            {picture}
          </Sensitive>
        )}
      </DialogContent>
    </Dialog>
  )
}
