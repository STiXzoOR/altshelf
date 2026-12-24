import { Card } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { GUIDE_CARD } from '@/modules/hub/guide'

/** One number, what it counts and what that means. */
interface HealthFigure {
  label: string
  value: string
  sub: string
}

interface HealthFiguresProps {
  figures: readonly HealthFigure[]
}

/** The figures as tiles: the first across a phone, and the ones it is made of under it. */
export function HealthFigures(props: HealthFiguresProps) {
  return (
    <dl className='grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4'>
      {props.figures.map((figure) => (
        <Card
          key={figure.label}
          data-slot='health-figure'
          className={cn(GUIDE_CARD, 'gap-0.5 p-4 first:col-span-2 md:p-5 md:first:col-span-1')}
        >
          <dt className='text-callout text-muted-foreground'>{figure.label}</dt>
          <dd className='text-header font-bold tabular-nums'>{figure.value}</dd>
          <dd className='text-callout text-muted-foreground'>{figure.sub}</dd>
        </Card>
      ))}
    </dl>
  )
}

/** When a source was last read. */
export interface LastRead {
  /** The instant, for a script. */
  at: string
  /** The date alone, under its column's head. */
  date: string
  /** The date with what it is of, where there is no head. */
  sentence: string
}

/** One source that could not be read. */
interface HealthRow {
  href: string
  name: string
  /** What happened, as a sentence. */
  reason: string
  lastRead: LastRead | null
}

interface HealthTableProps {
  /** What the table is called, for a reader. */
  label: string
  /** The three columns' heads. */
  heads: readonly [source: string, happened: string, lastRead: string]
  /** What stands for a date where there never was one. */
  neverRead: string
  rows: readonly HealthRow[]
}

/*
 * Three columns from an iPad on, and one on a phone, where a row is its three lines. Only the phone's takes the table
 * apart, and an older Safari then no longer reads it out as a table (WebKit bug 257458). So each part says its own role,
 * though it repeats what the element means.
 */
const LINE = 'max-md:block md:border-b md:border-border md:px-5 md:py-3 md:group-last/row:border-b-0'
const DETAIL = 'text-callout text-muted-foreground md:text-body'

export function HealthTable(props: HealthTableProps) {
  return (
    <Card className={GUIDE_CARD}>
      <table
        role='table'
        aria-label={props.label}
        className='w-full border-separate border-spacing-0 max-md:block md:table-fixed'
      >
        <thead role='rowgroup' className='max-md:sr-only'>
          <tr role='row'>
            {props.heads.map((head) => (
              <th
                key={head}
                role='columnheader'
                scope='col'
                className='border-b border-border px-5 py-3 text-start text-callout font-semibold text-muted-foreground last:w-1/4 nth-2:w-5/12'
              >
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role='rowgroup' className='max-md:block'>
          {props.rows.map((row) => (
            // The whole row is the link: its `::after` lies over the row, which is what `relative` is for.
            <tr
              key={row.href}
              role='row'
              className='group/row relative hover:bg-muted max-md:block max-md:border-b max-md:border-border max-md:px-4 max-md:py-3 max-md:last:border-b-0'
            >
              <th scope='row' role='rowheader' className={cn(LINE, 'text-start text-title-3 font-semibold')}>
                <IntentLink
                  href={row.href}
                  className='block truncate outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/30 focus-visible:after:ring-inset'
                >
                  {row.name}
                </IntentLink>
              </th>
              <td role='cell' className={cn(LINE, DETAIL)}>
                {row.reason}
              </td>
              <td role='cell' className={cn(LINE, DETAIL, 'tabular-nums')}>
                {row.lastRead === null ? (
                  props.neverRead
                ) : (
                  <time dateTime={row.lastRead.at}>
                    <span className='md:hidden'>{row.lastRead.sentence}</span>
                    <span className='max-md:hidden'>{row.lastRead.date}</span>
                  </time>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
