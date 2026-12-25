import type * as React from 'react'
import type { Listing } from '@altshelf/constants/catalog'
import { type Label, WARNING_LABELS } from '@altshelf/constants/labels'
import { Badge } from '@altshelf/ui/components/badge'
import { Item, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * One app as one row, on every page that shows one (redesign §6).
 *
 * It sits on `Item` because the primitive's `render` makes the row *be* the link: no wrapper between the row and its
 * click target. What a reader presses for something else stands beside that link and never inside it, where it would be
 * invalid markup and axe would fail it as `nested-interactive`. That is the `action`, and it is also the control that
 * lifts the blur on a mature icon, so with either of them the root is a `div` around the link. The link then covers the
 * whole row, and the two stand over it.
 *
 * `ItemTitle` and `ItemDescription` are deliberately not used: both carry `text-sm`, and overriding a registry font size
 * on every row is how a component ends up owning a type scale.
 */
interface LockupProps {
  listing: Listing
  /** Where the row goes. Without it the row is not a link, for a card that is one itself. */
  href?: string | undefined
  /** The icon: 64 under a page's title, 56 in a list or a shelf, 48 in a card. */
  size: 64 | 56 | 48
  /** `on-colour` is over artwork or a publisher's colour, where every word is white. */
  tone?: 'plain' | 'on-colour' | undefined
  /** The app is what the page is about, so its name is the page heading. */
  heading?: boolean | undefined
  /** The position on a ranked shelf. */
  rank?: number | undefined
  /** Its Get, beside the link. */
  action?: React.ReactNode
  /** What each label is called, in the reader's words. */
  labelWords: Readonly<Record<Label, string>>
  /** What lifts the blur on a mature icon. An English default lives beside `AppIcon`. */
  revealLabel?: string | undefined
  /** A hairline under the words, between this row and the next one in a list. */
  rule?: boolean | undefined
  /** The source whose copy it is, on that source's page. */
  sourceSlug?: string | undefined
  /** The publisher's colour as a header paints it, for the head a press shows. */
  ground?: string | undefined
  /** What that header is at its very top. */
  top?: string | undefined
  className?: string | undefined
}

const ICON = { 64: 'row', 56: 'list', 48: 'card' } as const

/** Where the hairline starts: under the words, so past the icon and the gap, and past the rank where there is one. */
const RULE = {
  64: { plain: 'before:start-19 desktop:before:start-19.5', ranked: 'before:start-27 desktop:before:start-28' },
  56: { plain: 'before:start-17 desktop:before:start-17.5', ranked: 'before:start-25 desktop:before:start-26' },
  48: { plain: 'before:start-15 desktop:before:start-15.5', ranked: 'before:start-23 desktop:before:start-24' }
} as const

const GAP = 'gap-3 desktop:gap-3.5'

interface LabelBadgesProps {
  labels: readonly Label[]
  labelWords: Readonly<Record<Label, string>>
  tone?: 'plain' | 'on-colour' | undefined
  className?: string | undefined
}

/** What there is to know about one copy before opening it. `labels` is already in the order it is said. */
export function LabelBadges(props: LabelBadgesProps) {
  if (props.labels.length === 0) {
    return null
  }

  return (
    <span data-slot='lockup-labels' className={cn('mt-1 flex flex-wrap gap-1', props.className)}>
      {props.labels.map((label) => (
        <Badge
          key={label}
          data-slot='lockup-label'
          // On a publisher's colour every label is white: amber would be one colour too many.
          variant={props.tone !== 'on-colour' && WARNING_LABELS.includes(label) ? 'warning' : 'label'}
          // 12 % and no more: at 15, white words on it fall to 4.4 over white artwork under a card's shade.
          className={props.tone === 'on-colour' ? 'bg-white/12 text-white' : undefined}
        >
          {props.labelWords[label]}
        </Badge>
      ))}
    </span>
  )
}

export function Lockup(props: LockupProps) {
  const app = props.listing.app
  const isOnColour = props.tone === 'on-colour'
  const isMature = app.sensitive === true
  const isSplit = props.action !== undefined || (isMature && props.href !== undefined)
  const line = app.subtitle ?? app.developer
  const NameTag = props.heading === true ? 'h1' : 'p'

  const icon = (
    <AppIcon
      app={app}
      size={ICON[props.size]}
      className={
        isOnColour ? 'bg-white/20 ring-1 ring-white/14 **:data-[slot=app-icon-fallback]:text-white' : undefined
      }
      {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
    />
  )

  const body = (
    <>
      {props.rank === undefined ? null : (
        <span
          data-slot='lockup-rank'
          className={cn('w-5 shrink-0 text-center text-title-3 font-semibold tabular-nums', isOnColour && 'text-white')}
        >
          {props.rank}
        </span>
      )}
      <ItemContent data-slot='lockup-body' className='min-w-0 gap-0'>
        <NameTag
          data-slot='lockup-name'
          dir='auto'
          // The publisher's words, in a language nobody named.
          lang=''
          className={cn(
            // `break-words`: a name that is one long word ends in the clamp's ellipsis, where a webkit box would cut it
            // at the column with none.
            'text-title-3 font-semibold break-words group-hover/item:[a_&]:underline',
            props.heading === true ? 'line-clamp-2' : 'line-clamp-1',
            isOnColour && 'text-white'
          )}
        >
          {app.name}
        </NameTag>
        {line === undefined ? null : (
          <p
            data-slot='lockup-subtitle'
            dir='auto'
            lang=''
            className={cn(
              'text-callout',
              props.size === 48 ? 'line-clamp-1' : 'line-clamp-2',
              isOnColour ? 'text-white/80' : 'text-muted-foreground'
            )}
          >
            {line}
          </p>
        )}
        <LabelBadges labels={app.labels} labelWords={props.labelWords} tone={props.tone} />
      </ItemContent>
    </>
  )

  const row = {
    'data-slot': 'lockup',
    'data-name': [app.name, app.subtitle, app.developer].filter(Boolean).join(' ').toLowerCase(),
    'data-category': app.category,
    'data-kinds': props.listing.kinds.join(' '),
    // `min-w-0`: a grid track sizes to its item's minimum, and an unwrapped line's minimum is the whole line.
    className: cn(
      'relative min-w-0',
      GAP,
      // A list's row, with room for a second line under the name. In a card the row is as tall as its icon.
      props.size === 56 && 'min-h-18.5 py-3 desktop:min-h-19',
      // What lifts the blur stands over the link, this row's or the card's around it.
      isMature && '[&_[data-slot=sensitive-reveal]]:z-1',
      props.rule === true && [
        'before:absolute before:end-0 before:bottom-0 before:h-[0.5px] before:bg-border',
        RULE[props.size][props.rank === undefined ? 'plain' : 'ranked']
      ],
      props.className
    )
  }

  // The primitive's own border, padding and hover ground belong to a boxed item. This row has none of them.
  const bare = 'flex-nowrap rounded-none border-0 [a]:hover:bg-transparent'
  const link =
    props.href === undefined ? undefined : (
      <IntentLink
        href={props.href}
        // A version's row leads to its history, which has no such head.
        opens={
          props.href.endsWith(`/apps/${encodeURIComponent(app.bundleId)}`)
            ? { kind: 'app', listing: props.listing, source: props.sourceSlug, ground: props.ground, top: props.top }
            : undefined
        }
      />
    )

  if (!isSplit) {
    return (
      <Item
        {...row}
        className={cn(bare, 'p-0', link !== undefined && 'after:absolute after:inset-0', row.className)}
        render={link}
      >
        {icon}
        {body}
      </Item>
    )
  }

  return (
    <div {...row} className={cn('flex items-center', row.className)}>
      {isMature ? icon : null}
      <Item
        data-slot='lockup-link'
        className={cn(bare, 'min-w-0 flex-1 p-0', GAP, link !== undefined && 'after:absolute after:inset-0')}
        render={link}
      >
        {isMature ? null : icon}
        {body}
      </Item>
      {props.action === undefined ? null : (
        // A Get leaves itself out where the reader's store cannot install the app, and its gap goes with it.
        <div data-slot='lockup-action' className='relative z-1 shrink-0 empty:hidden'>
          {props.action}
        </div>
      )}
    </div>
  )
}
