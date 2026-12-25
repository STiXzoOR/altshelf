import * as React from 'react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { Card } from '@altshelf/ui/components/card'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import type { BackTarget } from '@/components/storefront/back-link'
import { IntentLink } from '@/components/storefront/intent-link'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { SectionHeader } from '@/components/storefront/section-header'
import { StoreIcon } from '@/components/storefront/store-icon'
import type { StoreOption } from '@/modules/shell/store-options'

/**
 * The layout of the pages that explain (redesign §5): How installing works, and About.
 *
 * A title, the mark beside one sentence, and then sections, whose lists of things are cards. All of it is drawn on the
 * server, and every word is the page's.
 */

/** The card every list on these pages is: as round as the site's other cards, and as tall as what is in it. */
export const GUIDE_CARD = 'gap-0 rounded-3xl py-0 text-body shadow-sm'

/** The column of the pages' sections, under the title. */
export const GUIDE_STACK = 'mx-auto flex max-w-(--measure) flex-col gap-8 px-(--gutter) pt-2 pb-8 desktop:gap-10'

/** What is read rather than looked at keeps to a line somebody can follow. */
export const GUIDE_MEASURE = 'max-w-215'

interface GuideTitleProps {
  title: string
  lede: string
  /** Where a reader goes back to on a phone and an iPad: the installed app has no browser to do it with. */
  back: BackTarget
}

export function GuideTitle(props: GuideTitleProps) {
  return (
    <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
      <PageTitle title={props.title} lede={props.lede} back={props.back} />
    </div>
  )
}

interface GuideOpeningProps {
  children: React.ReactNode
}

/** The mark, and the page in one sentence. */
export function GuideOpening(props: GuideOpeningProps) {
  return (
    <div data-slot='guide-opening' className={cn('flex items-center gap-5', GUIDE_MEASURE)}>
      <LogoMark size={72} />
      <p className='text-title-1 font-semibold text-balance'>{props.children}</p>
    </div>
  )
}

interface GuideSectionProps {
  title: string
  /** Where a link into the page lands. */
  id?: string | undefined
  className?: string | undefined
  children: React.ReactNode
}

export function GuideSection(props: GuideSectionProps) {
  const heading = React.useId()

  return (
    <section
      id={props.id}
      data-slot='guide-section'
      aria-labelledby={heading}
      className={cn('flex min-w-0 flex-col gap-3 text-body', props.className)}
    >
      <SectionHeader id={heading} title={props.title} level={2} className='mb-0' />
      {props.children}
    </section>
  )
}

interface GuideStepsProps {
  /** What the list is called, for a reader. */
  label: string
  children: React.ReactNode
}

/** The steps, one under the other, and the later two side by side where there is room. */
export function GuideSteps(props: GuideStepsProps) {
  return (
    <ol aria-label={props.label} className='grid gap-4 md:grid-cols-2'>
      {props.children}
    </ol>
  )
}

interface GuideStepProps {
  number: string
  title: string
  body: string
  className?: string | undefined
  children?: React.ReactNode
}

export function GuideStep(props: GuideStepProps) {
  return (
    <li data-slot='guide-step' className={props.className}>
      <Card className={cn(GUIDE_CARD, 'h-full gap-3 p-5 md:p-6')}>
        <span
          aria-hidden='true'
          className='grid size-8 place-items-center rounded-full bg-primary/12 text-body font-bold text-primary dark:bg-primary/17'
        >
          {props.number}
        </span>
        <h3 className='text-title-1 font-bold text-balance'>{props.title}</h3>
        <p className={cn('text-muted-foreground', GUIDE_MEASURE)}>{props.body}</p>
        {props.children}
      </Card>
    </li>
  )
}

export interface GuideStore {
  option: StoreOption
  /** Its full name, which a row has the room for. */
  name: string
  /** What Get does with it, and what it asks of a reader. */
  line: string
  /** Where it is had from. */
  home: string
}

interface GuideStoresProps {
  label: string
  stores: readonly GuideStore[]
}

export function GuideStores(props: GuideStoresProps) {
  return (
    <ul aria-label={props.label} className='grid gap-x-8 gap-y-4 pt-1 md:grid-cols-2'>
      {props.stores.map((store) => (
        <li key={store.option.value}>
          <Item
            render={<a href={store.home} rel='noopener noreferrer' />}
            // The fill under a pointer goes 8 past the words, and takes no room for it.
            className='-m-2 w-auto flex-nowrap gap-3 border-0 p-2'
          >
            <ItemMedia>
              <StoreIcon option={store.option} size={36} />
            </ItemMedia>
            <ItemContent className='gap-0'>
              <ItemTitle className='text-title-3 font-semibold'>{store.name}</ItemTitle>
              <ItemDescription className='line-clamp-none text-callout'>{store.line}</ItemDescription>
            </ItemContent>
          </Item>
        </li>
      ))}
    </ul>
  )
}

interface GuideTermProps {
  /** The word itself, or the badge that carries it elsewhere on the site. */
  term: React.ReactNode
  children: React.ReactNode
}

/** One term and what it means: a row of a card. */
export function GuideTerm(props: GuideTermProps) {
  return (
    <div
      data-slot='guide-term'
      className='grid gap-1.5 border-b border-border px-5 py-4 last:border-b-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4'
    >
      <h3 className='flex items-start'>{props.term}</h3>
      <p className='text-muted-foreground'>{props.children}</p>
    </div>
  )
}

interface GuideLinkProps {
  href: string
  icon: IconSvgElement
  label: string
}

/** A way on, as a card of one row. */
export function GuideLink(props: GuideLinkProps) {
  return (
    <Item
      data-slot='guide-link'
      render={<IntentLink href={props.href} />}
      className='min-h-14 flex-nowrap gap-3 rounded-3xl border-0 bg-card px-5 py-3 shadow-sm'
    >
      <Icon icon={props.icon} size={20} strokeWidth={2} className='text-primary' />
      <ItemContent>
        <ItemTitle className='text-title-3 font-semibold'>{props.label}</ItemTitle>
      </ItemContent>
      <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.4} className='text-muted-foreground' />
    </Item>
  )
}
