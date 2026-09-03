import { AlertCircleIcon } from '@hugeicons/core-free-icons'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * How somebody tells us a source is wrong.
 *
 * A link, not a button. It opens an issue on another site, and a button would promise that something happens
 * here — which is the difference between "we recorded your report" and "we sent you somewhere to write one".
 */
interface ReportLinkProps {
  href: string
  label: string
  className?: string | undefined
}

export function ReportLink(props: ReportLinkProps) {
  return (
    <a
      data-slot='report-link'
      href={props.href}
      rel='noopener noreferrer'
      className={cn(
        'inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground',
        props.className
      )}
    >
      <Icon icon={AlertCircleIcon} size={14} />
      {props.label}
    </a>
  )
}
