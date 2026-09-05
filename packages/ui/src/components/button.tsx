import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@altshelf/ui/lib/utils'

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-4xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/80',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        link: 'text-primary underline-offset-4 hover:underline',
        /**
         * The Get pill, as every App Store draws it: the key colour as the words on a tenth of itself, never filled.
         * The caps are iOS's; apps.apple.com sets the same pill in sentence case, so from `lg` the caps come off.
         * The tint deepens a step under the pointer, which is the one thing Apple's pill does on hover.
         */
        pill: 'rounded-full bg-primary/10 font-bold text-primary uppercase hover:bg-primary/15 lg:normal-case',
        /** And where the ground is a publisher's screenshot, and unknown to us. */
        glass: 'rounded-full bg-white/25 font-bold text-white backdrop-blur-sm backdrop-saturate-150 hover:bg-white/35',
        /**
         * On a publisher's colour — a hero, a card on the tint pair. The primary control inverts the pair, as
         * AltStore's Get does on a tinted row: the foreground as the pill, the tint as its words, which the pair
         * already guarantees reach AA. Glass would sit at 3:1 on a bare tint, and the key colour would vanish on a
         * hero that is the key colour.
         */
        tint: 'rounded-full bg-tint-foreground font-bold text-tint uppercase hover:bg-tint-foreground/90 lg:normal-case',
        /** The secondary control on a tint: an outline in the foreground. */
        'tint-outline':
          'rounded-full border-tint-foreground/40 bg-transparent font-bold text-tint-foreground hover:bg-tint-foreground/10'
      },
      size: {
        default: 'h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pe-2.5 has-data-[icon=inline-start]:ps-2.5',
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1 px-3 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2',
        lg: 'h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pe-3 has-data-[icon=inline-start]:ps-3',
        icon: 'size-9',
        'icon-xs': "size-6 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot='button' className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
