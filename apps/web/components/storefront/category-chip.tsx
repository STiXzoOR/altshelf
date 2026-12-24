import { Badge } from '@altshelf/ui/components/badge'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/** One category, as a pill of glass over the page's wash (redesign §4.2): the way into its page. */
interface CategoryChipProps {
  label: string
  href: string
  className?: string | undefined
}

/** 34px tall, and 46 to a finger through the `::after`, which a clipped pill would lose. */
const CHIP =
  'relative h-8.5 shrink-0 overflow-visible rounded-full px-3.75 text-sm font-medium text-foreground material-glass after:absolute after:inset-x-0 after:-inset-y-1.5'

export function CategoryChip(props: CategoryChipProps) {
  return (
    <Badge
      data-slot='category-chip'
      variant='outline'
      render={<IntentLink href={props.href} />}
      className={cn(CHIP, props.className)}
    >
      {props.label}
    </Badge>
  )
}
