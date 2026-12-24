import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { PAGE_TRAY, SEGMENT, TRACK } from '@/components/storefront/segmented-style'

/** One of a few pages a reader chooses between. */
export interface SegmentedLink {
  value: string
  label: string
  href: string
}

/**
 * The segmented control where each choice is a page of its own, as a list's order is.
 *
 * It looks like `segmented` and is links: it works before any script does, and a copied link says the choice. The reader
 * keeps their place on the page, because what they chose is under the control.
 */
interface SegmentedLinksProps {
  /** What the links choose between, for a reader. */
  label: string
  /** The choice this page is. */
  value: string
  options: readonly SegmentedLink[]
}

export function SegmentedLinks(props: SegmentedLinksProps) {
  return (
    <div data-slot='segmented-tray' className={cn('no-scrollbar overflow-x-auto', PAGE_TRAY)}>
      <nav
        data-slot='segmented'
        aria-label={props.label}
        className={cn('flex items-center gap-1 material-glass', TRACK)}
      >
        {props.options.map((option) => (
          <IntentLink
            key={option.value}
            data-slot='segmented-item'
            href={option.href}
            scroll={false}
            keepsFocus
            aria-current={option.value === props.value ? 'page' : undefined}
            className={cn(
              'inline-flex items-center justify-center whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30',
              SEGMENT,
              'aria-[current=page]:font-semibold aria-[current=page]:material-thumb'
            )}
          >
            {option.label}
          </IntentLink>
        ))}
      </nav>
    </div>
  )
}
