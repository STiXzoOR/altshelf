'use client'

import type { Health } from '@altshelf/constants/catalog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@altshelf/ui/components/tooltip'
import { cn, cva } from '@altshelf/ui/lib/utils'

/**
 * Whether a source's feed answered the last time anyone asked.
 *
 * The dot is `aria-hidden` and the words are real text, so a reader is told "feed unreachable" rather than being
 * shown a colour they may not be able to see. The tooltip is for the reader who is only looking; the same words
 * are in the accessible name underneath it.
 */
const markVariants = cva('size-2 shrink-0 rounded-full', {
  variants: {
    health: {
      healthy: 'bg-primary',
      degraded: 'bg-secondary-foreground/40',
      unreachable: 'bg-destructive'
    }
  },
  defaultVariants: { health: 'healthy' }
})

export interface HealthLabels {
  healthy: string
  degraded: string
  unreachable: string
}

interface HealthDotProps {
  health: Health
  /** What each state is called, in the caller's words. */
  labels: HealthLabels
  className?: string | undefined
}

export function HealthDot(props: HealthDotProps) {
  const label = props.labels[props.health]

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          data-slot='health-dot'
          render={<button type='button' aria-label={label} />}
          // The mark is eight pixels and the label only shows from `lg`, so on a phone the whole control would
          // be an eight-pixel target. `min-h-6 min-w-6` gives it the twenty-four WCAG 2.2 asks for without
          // changing what is drawn; Lighthouse's `target-size` audit is what caught it.
          className={cn(
            'inline-flex min-h-6 min-w-6 items-center justify-center gap-1.5 text-xs text-muted-foreground lg:min-w-0 lg:justify-start',
            props.className
          )}
        >
          <span aria-hidden='true' data-slot='health-dot-mark' className={markVariants({ health: props.health })} />
          <span className='sr-only lg:not-sr-only'>{label}</span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
