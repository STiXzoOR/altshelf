import { Button as ButtonPrimitive, type ButtonProps } from '@ui-sdk/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

const buttonVariants = cva(
  // Luma's base, less its press translate: on the App Store nothing moves under a press, the ground darkens
  // (spec §20.7).
  "group/button inline-flex shrink-0 items-center justify-center rounded-4xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:not-focus-visible:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:not-focus-visible:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** Its ground is the ring's colour, so the ring stands off it, as on `filled` and `tinted`. */
        default:
          'bg-primary text-primary-foreground hover:bg-primary/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30',
        link: 'text-primary underline-offset-4 hover:underline',
        /**
         * Get, and every pill on a row: the key colour as words on 12 % of itself, 16 under the pointer, 14 pressed, and
         * 17, 21 and 19 in dark, where the mint reads lighter. No stronger, or the words fall under AA. Only the ground
         * moves: 150ms out, 200 under the pointer.
         */
        pill: 'rounded-full bg-primary/12 font-bold text-primary transition-[background-color] duration-150 ease-out hover:bg-primary/16 hover:duration-200 active:bg-primary/14 dark:bg-primary/17 dark:hover:bg-primary/21 dark:active:bg-primary/19',
        /** `.get-button.blue`: the key colour under white, a shade darker under the pointer and pressed. */
        filled:
          'rounded-full bg-primary font-bold text-primary-foreground transition-[background-color] duration-150 ease-out hover:bg-[color-mix(in_srgb,var(--primary),black_3%)] hover:duration-200 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-[color-mix(in_srgb,var(--primary),black_6%)]',
        /**
         * Clear glass under white words, for a publisher's artwork, where the ring is white too. The light moves under the
         * pointer, never the glass.
         */
        glass:
          'rounded-full font-bold text-white material-clear transition-[filter] duration-150 ease-out hover:brightness-110 focus-visible:border-white focus-visible:ring-white active:brightness-95',
        /** The key colour as glass: the primary action. */
        tinted:
          'rounded-full font-semibold material-tinted transition-[filter] duration-150 ease-out hover:brightness-105 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:brightness-95'
      },
      size: {
        default: 'h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pe-2.5 has-data-[icon=inline-start]:ps-2.5',
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1 px-3 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2',
        lg: 'h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pe-3 has-data-[icon=inline-start]:ps-3',
        /**
         * Get and its kin: 30px, 28 on a desktop, with a 15px word on every device (redesign, amended 2026-12-23). The
         * `::after` is the 44px a finger needs, 8px beyond what is drawn.
         */
        pill: 'relative h-7.5 min-w-18 gap-1 px-4 text-body after:absolute after:-inset-2 desktop:h-7',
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
  render,
  'data-slot': slot = 'button',
  ...props
}: ButtonProps & SlotProps & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      render={slotted('button', slot, render)}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
