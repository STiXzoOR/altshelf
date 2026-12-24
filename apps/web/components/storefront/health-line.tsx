import { Alert01Icon } from '@hugeicons/core-free-icons'
import type { Health } from '@altshelf/constants/catalog'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * One quiet line on a page whose source could not be read, since when, and that what follows is what it last said.
 *
 * It stands where a notice does and looks like one, but nobody can dismiss it: it is about today and not about the
 * source.
 */
interface HealthLineProps {
  health: Health
  /** The sentence, in the caller's words. */
  line: string
  className?: string | undefined
}

export function HealthLine(props: HealthLineProps) {
  if (props.health === 'healthy') {
    return null
  }

  return (
    <p
      data-slot='health-line'
      data-health={props.health}
      className={cn('flex items-start gap-2 text-callout text-muted-foreground', props.className)}
    >
      <Icon icon={Alert01Icon} size={16} strokeWidth={2} className='mt-px shrink-0' />
      <span className='min-w-0'>{props.line}</span>
    </p>
  )
}
