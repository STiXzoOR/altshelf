'use client'

import * as React from 'react'
import { ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { useBoolean } from 'usehooks-ts'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * Artwork from a source a reviewer flagged, behind a blur the reader chooses to lift.
 *
 * The blur comes from the document, not from JavaScript: the boot script sets `html[data-nsfw]` before first
 * paint and `in-data-[nsfw=blur]` responds to it in CSS. If the blur waited for hydration the artwork would be
 * plainly visible for as long as that takes, which is the one moment it must not be.
 *
 * Revealing is per element and per page. It is not stored, because "show me this one" and "show me these always"
 * are different requests and only the second is a preference.
 *
 * The control is a glyph with its name read out, because most of these sit over a 56-pixel icon and the words laid
 * across a tile read as a stray line of text over every flagged row. A hero or a Today card has room, and says so
 * with `labelled`.
 */
interface SensitiveProps {
  children: React.ReactNode
  /** What the control will reveal, in the caller's words. */
  revealLabel: string
  /** Show the words beside the glyph. For a surface with room: a hero, an editorial card. */
  labelled?: boolean | undefined
  /** Lifted already, where the same picture is shown beside it. */
  isLifted?: boolean | undefined
  /** Told when the reader lifts it, for the same picture shown again beside it. */
  onReveal?: (() => void) | undefined
  className?: string | undefined
}

export function Sensitive(props: SensitiveProps) {
  const revealed = useBoolean(false)
  const placeRef = React.useRef<HTMLSpanElement>(null)
  const isRevealed = revealed.value || props.isLifted === true

  return (
    <span
      ref={placeRef}
      // Takes the focus from the control, which goes when it is pressed.
      tabIndex={-1}
      data-slot='sensitive'
      data-revealed={isRevealed ? 'true' : undefined}
      className={cn('group/sensitive relative block overflow-hidden outline-none', props.className)}
    >
      <span
        data-slot='sensitive-content'
        className='block transition-[filter] duration-200 in-data-[nsfw=blur]:blur-xl group-data-[revealed]/sensitive:blur-none'
      >
        {props.children}
      </span>
      {isRevealed ? null : (
        <Button
          data-slot='sensitive-reveal'
          variant='secondary'
          onClick={() => {
            placeRef.current?.focus({ preventScroll: true })
            revealed.setTrue()
            props.onReveal?.()
          }}
          className='absolute inset-0 hidden size-full rounded-none focus-visible:ring-inset in-data-[nsfw=blur]:inline-flex'
        >
          <Icon icon={ViewOffSlashIcon} size={20} strokeWidth={2} />
          <span data-slot='sensitive-reveal-label' className={props.labelled === true ? undefined : 'sr-only'}>
            {props.revealLabel}
          </span>
        </Button>
      )}
    </span>
  )
}
