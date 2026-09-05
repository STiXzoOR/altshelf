import type { Health } from '@altshelf/constants/catalog'
import { cn, cva } from '@altshelf/ui/lib/utils'

/**
 * A coloured dot with the words beside it from `lg` and read out below, saying what the last index run found.
 *
 * A server component with the browser's own tooltip: the front carries twelve of these in its top-sources
 * cards and the directory twenty-four, and each was a tooltip island with its own positioning engine to
 * hydrate — most of the blocking time the preview measured, for a hover the `title` attribute gives for free.
 * The mark keeps a twenty-four pixel box below `lg`, where the label is read rather than shown, so the target
 * a pointer can rest on is not eight pixels wide.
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
  labels: HealthLabels
  /** Show the words at every size. For a hero, which has room; a card keeps them for a reader below `lg`. */
  labelled?: boolean | undefined
  className?: string | undefined
}

export function HealthDot(props: HealthDotProps) {
  const label = props.labels[props.health]

  return (
    <span
      data-slot='health-dot'
      data-health={props.health}
      title={label}
      className={cn(
        'inline-flex min-h-6 min-w-6 items-center justify-center gap-1.5 text-xs text-muted-foreground lg:min-w-0 lg:justify-start',
        props.className
      )}
    >
      <span aria-hidden='true' data-slot='health-dot-mark' className={markVariants({ health: props.health })} />
      <span data-slot='health-dot-label' className={props.labelled === true ? undefined : 'sr-only lg:not-sr-only'}>
        {label}
      </span>
    </span>
  )
}
