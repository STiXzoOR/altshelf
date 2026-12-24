import type * as React from 'react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import type { CarrierView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { Badge } from '@altshelf/ui/components/badge'
import { Icon } from '@altshelf/ui/components/icon'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger
} from '@altshelf/ui/components/responsive-dialog'
import { cn } from '@altshelf/ui/lib/utils'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { IntentLink } from '@/components/storefront/intent-link'
import { LabelBadges } from '@/components/storefront/lockup'
import { SectionHeader } from '@/components/storefront/section-header'
import { SourceIcon } from '@/components/storefront/source-icon'
import { OfficialMark, type TrustLabels } from '@/components/storefront/trust-badge'

/**
 * The sources that carry this app: one card with the recommended copy, and a row that opens every one of them.
 *
 * Each has its own Get. The same app from two sources is two different downloads — different versions, different
 * signers — so one button for the app would have to choose, and choosing silently is how a person ends up with a build
 * they did not pick. The name goes to that source's page for the app. The row itself is no link, because a link around a
 * button is invalid markup.
 *
 * The page makes the Gets, through `installFor`, because only it knows what each source hands over.
 */
interface AvailableFromWords {
  heading: string
  recommended: string
  /** The row that opens the rest: "Listed in 5 other sources". */
  others: string
  /** The dialog's title, and the line under it. */
  title: string
  description: string
  /** Why one is recommended, at the dialog's foot. */
  why: string
  close: string
}

interface AvailableFromProps {
  carriers: readonly CarrierView[]
  words: AvailableFromWords
  trustLabels: TrustLabels
  healthLabels: HealthLabels
  /** What each label is called. */
  labelWords: Readonly<Record<Label, string>>
  versionLabel: (version: string) => string
  installFor: (carrier: CarrierView) => React.ReactNode
}

const CARD = 'overflow-hidden rounded-3xl bg-card'
const ROW = 'flex min-h-16 items-center gap-3 border-b-[0.5px] border-border px-4 py-2.5 last:border-b-0'

export function AvailableFrom(props: AvailableFromProps) {
  const words = props.words
  const recommended = props.carriers.find((carrier) => carrier.canonical) ?? props.carriers[0]
  if (recommended === undefined) {
    return null
  }

  const hasOthers = props.carriers.length > 1

  const row = (carrier: CarrierView): React.ReactNode => {
    const source = carrier.source
    const facts = [
      props.trustLabels[source.trust],
      ...(carrier.version === undefined ? [] : [props.versionLabel(carrier.version)])
    ].join(' · ')

    return (
      <>
        <span className='size-10 shrink-0'>
          <SourceIcon source={source} />
        </span>
        <div className='min-w-0 flex-1'>
          <p data-slot='available-from-title' className='flex flex-wrap items-center gap-x-1.5 gap-y-0.5'>
            <span className='flex max-w-full min-w-0 items-center gap-1.5'>
              <IntentLink
                href={carrier.installHref}
                data-slot='available-from-name'
                className='max-w-full min-w-0 truncate text-title-3 font-semibold hover:underline'
              >
                {source.name}
              </IntentLink>
              {source.trust === 'official' ? <OfficialMark label={props.trustLabels.official} /> : null}
            </span>
            {hasOthers && carrier === recommended ? <Badge variant='trust'>{words.recommended}</Badge> : null}
          </p>
          <p className='text-callout wrap-anywhere text-muted-foreground tabular-nums'>{facts}</p>
          {source.health === 'healthy' ? null : (
            <HealthDot health={source.health} labels={props.healthLabels} labelled className='justify-start' />
          )}
          <LabelBadges labels={carrier.labels} labelWords={props.labelWords} />
        </div>
        <div className='shrink-0 empty:hidden'>{props.installFor(carrier)}</div>
      </>
    )
  }

  return (
    <section data-slot='available-from' aria-label={words.heading}>
      <SectionHeader title={words.heading} level={2} />
      <div className={cn(CARD, 'shadow-sm')}>
        <div data-slot='available-from-row' className={ROW}>
          {row(recommended)}
        </div>
        {!hasOthers ? null : (
          <ResponsiveDialog>
            <ResponsiveDialogTrigger className='flex min-h-14 w-full items-center gap-3 px-4 text-start text-body outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset'>
              <span className='flex-1'>{words.others}</span>
              <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.5} className='text-muted-foreground' />
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent closeLabel={words.close} className='sm:max-w-lg'>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle className='text-title-2 font-bold'>{words.title}</ResponsiveDialogTitle>
                <ResponsiveDialogDescription className='text-body'>{words.description}</ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <ResponsiveDialogBody className='flex flex-col gap-3'>
                <ul className={cn(CARD, 'shrink-0 ring-[0.5px] ring-border')}>
                  {props.carriers.map((carrier) => (
                    <li key={carrier.source.slug} data-slot='available-from-row' className={ROW}>
                      {row(carrier)}
                    </li>
                  ))}
                </ul>
                <p className='px-3 text-callout text-muted-foreground'>{words.why}</p>
              </ResponsiveDialogBody>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        )}
      </div>
    </section>
  )
}
