import { cn } from '@altshelf/ui/lib/utils'

/**
 * The desktop footer: one line about what the clients do, and the project's own link.
 *
 * Hidden below `lg` because a phone has the settings sheet instead, which is where the App Store puts the same
 * information. A footer under a tab bar is a footer nobody reaches.
 */
interface FooterProps {
  /** What the stores do, in the caller's words. */
  note: string
  linkHref?: string
  linkLabel?: string
  className?: string
}

export function Footer(props: FooterProps) {
  return (
    <footer
      data-slot='footer'
      className={cn('hidden bg-muted px-10 py-4 text-xs text-muted-foreground lg:block', props.className)}
    >
      <div className='mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-3'>
        <p data-slot='footer-note'>{props.note}</p>
        {props.linkHref === undefined || props.linkLabel === undefined ? null : (
          <a data-slot='footer-link' href={props.linkHref} rel='noopener noreferrer' className='hover:text-primary'>
            {props.linkLabel}
          </a>
        )}
      </div>
    </footer>
  )
}
