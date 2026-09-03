import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'

/**
 * A source's name as its lockup: the first word in the brand face, the rest trailing it.
 *
 * The split is typographic, so the two halves sit in one element whose text is the whole name — and the space
 * between them is a real character rather than a flex gap. A reader hearing "STiX" and then "Apps" as separate
 * runs has been told a layout decision rather than a name.
 */
const wordmarkVariants = cva('inline-flex', {
  variants: {
    stacked: {
      true: 'flex-col items-start',
      false: 'items-baseline'
    }
  },
  defaultVariants: { stacked: false }
})

interface WordmarkProps extends VariantProps<typeof wordmarkVariants> {
  name: string
  className?: string | undefined
}

export function Wordmark(props: WordmarkProps) {
  const words = props.name.trim().split(/\s+/)
  const tail = words.slice(1).join(' ')

  return (
    <span data-slot='wordmark' className={cn(wordmarkVariants({ stacked: props.stacked }), props.className)}>
      <span data-slot='wordmark-mark' className='font-wordmark text-lg font-bold tracking-tight'>
        {words[0]}
      </span>
      {tail === '' ? null : (
        <span data-slot='wordmark-tail' className='text-sm text-muted-foreground'>
          {` ${tail}`}
        </span>
      )}
    </span>
  )
}
