'use client'

import * as React from 'react'
import Image from 'next/image'
import { Copy01Icon, Download01Icon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import type { StoreId } from '@altshelf/constants/catalog'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@altshelf/ui/components/item'
import { RadioGroup, RadioGroupItem } from '@altshelf/ui/components/radio-group'
import {
  ResponsivePopoverBody,
  ResponsivePopoverDescription,
  ResponsivePopoverTitle
} from '@altshelf/ui/components/responsive-popover-content'
import { Spinner } from '@altshelf/ui/components/spinner'
import { Switch } from '@altshelf/ui/components/switch'
import { cn } from '@altshelf/ui/lib/utils'
import { StoreIcon } from '@/components/storefront/store-icon'
import { useCopy } from '@/hooks/use-copy'
import { STORE_ICONS } from '@/modules/shell/store-icons'

/**
 * What stands under the head of Get's panel (redesign §7.1): on a phone and an iPad the stores to choose from, and on a
 * desktop, which has none, the ways to the phone.
 *
 * Every row stands on a solid group. The panel is glass, and small words on bare glass depend on what is behind it.
 */

/** A group's ground. */
const GROUP = 'shrink-0 overflow-hidden rounded-2xl bg-card ring-[0.5px] ring-border desktop:ring-0'

/** The scrolling part, to the panel's edges, so that it cuts neither a focus ring nor the button's shadow. */
const BODY =
  'flex flex-col gap-3.5 -mx-4 -mb-4 px-4 pb-5 tablet:-mx-5 tablet:-mb-5 tablet:px-5 tablet:pb-5 desktop:-mx-5 desktop:-mb-5 desktop:px-5 desktop:pb-5'

const HEADING = 'mb-1.5 text-callout font-semibold text-muted-foreground'

/** The words of a row and what is at its end, with the hairline under both and not under the picture. */
const ROW_WORDS = 'flex min-w-0 flex-1 items-center gap-2.5 self-stretch border-b-[0.5px] border-border py-2.5 pe-3.5'

/** The registry's picture stands at the top of a row that has a description. */
const MIDDLE =
  'group-has-data-[slot=item-description]/item:translate-y-0 group-has-data-[slot=item-description]/item:self-center'

interface FootnoteProps {
  children: string
}

const Footnote = (props: FootnoteProps) => (
  <p
    data-slot='get-footnote'
    className='px-3 text-center text-xs/4 text-pretty text-muted-foreground desktop:px-1 desktop:text-start'
  >
    {props.children}
  </p>
)

/**
 * The top of Get's panel: what it is about, and the panel's own name (redesign §7.1). It is there from the first moment,
 * with an empty tile until the icon is known, so nothing under it moves.
 */
interface GetHeadProps {
  title: string
  /** "Version 2.0.1 · 207 MB", or a source's trust and how many apps it has. */
  detail?: string | undefined
  /** What `Warning` says under it, for a listener, who is read this as the panel opens. */
  warning?: string | undefined
  icon?: React.ReactNode
}

export function GetHead(props: GetHeadProps) {
  return (
    <div data-slot='get-head' className='flex shrink-0 items-center gap-3 px-1'>
      <span
        data-slot='get-head-icon'
        className='grid size-13 shrink-0 rounded-icon bg-muted *:size-full desktop:size-10'
      >
        {props.icon}
      </span>
      <div className='min-w-0 flex-1'>
        <ResponsivePopoverTitle className='text-[1.0625rem] leading-snug font-semibold break-words'>
          {props.title}
        </ResponsivePopoverTitle>
        {props.detail === undefined ? null : (
          <ResponsivePopoverDescription className='mt-0 text-callout tabular-nums'>
            {props.detail}
            {props.warning === undefined ? null : (
              <>
                {' '}
                <span className='sr-only'>{props.warning}</span>
              </>
            )}
          </ResponsivePopoverDescription>
        )}
      </div>
    </div>
  )
}

interface GetWaitingWords {
  loading: string
  failed: string
  retry: string
}

interface GetWaitingProps {
  words: GetWaitingWords
  hasFailed: boolean
  onRetry: () => void
}

/** The panel's middle until there is something to choose from: a spinner, or what went wrong and another try. */
export function GetWaiting(props: GetWaitingProps) {
  return (
    <output data-slot='get-waiting' className='grid min-h-40 place-content-center justify-items-center gap-3'>
      {props.hasFailed ? (
        <>
          <p className='text-body text-muted-foreground'>{props.words.failed}</p>
          <Button variant='pill' size='pill' onClick={props.onRetry}>
            {props.words.retry}
          </Button>
        </>
      ) : (
        <Spinner aria-label={props.words.loading} role='img' className='size-6 text-muted-foreground' />
      )}
    </output>
  )
}

interface WarningProps {
  /** Nothing yet, for a region that is there before its words: only such a one is sure to be read out. */
  children: string | undefined
}

/** Amber on its own tint, on a solid ground: on bare glass it falls below what can be read. */
export const Warning = (props: WarningProps) => (
  // Empty, it takes back the gap that the list gives it.
  <div role='status' className='shrink-0 empty:-mb-3.5'>
    {props.children === undefined ? null : (
      <div data-slot='get-warning' className={GROUP}>
        <p className='flex gap-2.5 bg-warning-tint px-4 py-3 text-callout text-warning'>
          <Icon icon={InformationCircleIcon} size={17} strokeWidth={2} className='shrink-0' />
          {props.children}
        </p>
      </div>
    )}
  </div>
)

interface StoreChoiceOption {
  store: StoreId
  name: string
  /** What happens there. */
  line: string
}

interface StoreChoiceProps {
  /** That the reader's own store is not among them, and why they are asked. */
  warning?: string | undefined
  /** "Install with", over the stores. */
  label: string
  options: readonly StoreChoiceOption[]
  value: StoreId
  onValueChange: (store: StoreId) => void
  rememberLabel: string
  isKept: boolean
  onKeptChange: (isKept: boolean) => void
  /** "Open in SideStore". */
  openLabel: string
  /** The chosen store's own link. */
  href: string
  onOpen: () => void
  footnote: string
}

export function StoreChoice(props: StoreChoiceProps) {
  const id = React.useId()

  return (
    <ResponsivePopoverBody data-slot='store-choice' className={BODY}>
      <Warning>{props.warning}</Warning>
      <div>
        <p id={`${id}-label`} className={cn(HEADING, 'px-4')}>
          {props.label}
        </p>
        <RadioGroup
          aria-labelledby={`${id}-label`}
          value={props.value}
          onValueChange={(value) => {
            const option = props.options.find((candidate) => candidate.store === value)
            if (option !== undefined) {
              props.onValueChange(option.store)
            }
          }}
          className={cn(GROUP, 'gap-0')}
        >
          {props.options.map((option) => (
            <Item
              key={option.store}
              data-slot='store-choice-option'
              // A label, so the whole row is the control's.
              render={<label />}
              className='min-h-15 flex-nowrap gap-3 rounded-none border-0 py-0 ps-3.5 pe-0 hover:bg-muted'
            >
              <ItemMedia className={MIDDLE}>
                <StoreIcon
                  option={{ value: option.store, label: option.name, icon: STORE_ICONS[option.store] }}
                  size={36}
                />
              </ItemMedia>
              <span className={cn(ROW_WORDS, 'in-[label:last-child]:border-b-0')}>
                <ItemContent className='gap-0'>
                  <ItemTitle id={`${id}-${option.store}`} className='text-title-3 font-semibold'>
                    {option.name}
                  </ItemTitle>
                  <ItemDescription id={`${id}-${option.store}-line`} className='line-clamp-none text-callout'>
                    {option.line}
                  </ItemDescription>
                </ItemContent>
                <RadioGroupItem
                  size='lg'
                  value={option.store}
                  aria-labelledby={`${id}-${option.store}`}
                  aria-describedby={`${id}-${option.store}-line`}
                />
              </span>
            </Item>
          ))}
        </RadioGroup>
      </div>
      <label className={cn(GROUP, 'flex min-h-13 items-center gap-3 py-2 ps-4 pe-3.5 text-title-3')}>
        <span className='flex-1'>{props.rememberLabel}</span>
        <Switch size='lg' checked={props.isKept} onCheckedChange={props.onKeptChange} />
      </label>
      <a
        data-slot='get-open'
        href={props.href}
        onClick={(event) => {
          // Followed from code: the panel closes on this press, and a link that has left the page goes nowhere.
          event.preventDefault()
          props.onOpen()
        }}
        className={cn(buttonVariants({ variant: 'tinted' }), 'h-13 w-full text-[1.0625rem]')}
      >
        {props.openLabel}
      </a>
      <Footnote>{props.footnote}</Footnote>
    </ResponsivePopoverBody>
  )
}

interface ActionRowProps {
  icon: React.ComponentProps<typeof Icon>['icon']
  title: string
  line: string
  render: React.ReactElement
}

/** One thing to do on a computer: a glyph on the key colour's tint, what it does, and a line on why. */
function ActionRow(props: ActionRowProps) {
  return (
    <Item
      data-slot='computer-panel-action'
      render={props.render}
      className='flex-nowrap gap-3 rounded-none border-0 border-b-[0.5px] border-border px-3.5 py-3 text-start -outline-offset-2 last:border-b-0 hover:bg-muted'
    >
      <ItemMedia className={MIDDLE}>
        <span className='grid size-8 place-items-center rounded-[10px] bg-primary/12 text-primary dark:bg-primary/17'>
          <Icon icon={props.icon} size={18} strokeWidth={2} />
        </span>
      </ItemMedia>
      <ItemContent className='gap-0'>
        <span className='text-body font-semibold'>{props.title}</span>
        <span className='text-callout text-muted-foreground'>{props.line}</span>
      </ItemContent>
    </Item>
  )
}

interface ComputerFile {
  href: string
  label: string
  /** What for, and how large. */
  line: string
}

interface ComputerPanelProps {
  /** The page's address as a code, drawn by the server. */
  codeSrc: string
  scanTitle: string
  scanLine: string
  /** "On this computer", over what can be done there. */
  heading: string
  /** The publisher's own file, where there is one a computer can install. */
  file?: ComputerFile | undefined
  copyLabel: string
  copyLine: string
  /** The page to copy the address of. */
  address: string
  onCopied: () => void
  footnote: string
}

export function ComputerPanel(props: ComputerPanelProps) {
  const clipboard = useCopy()
  const id = React.useId()

  async function copy(): Promise<void> {
    if (await clipboard.copy(props.address)) {
      props.onCopied()
    }
  }

  return (
    <ResponsivePopoverBody data-slot='computer-panel' className={BODY}>
      <div className={cn(GROUP, 'flex items-center gap-4 p-3.5')}>
        <Image
          data-slot='get-code'
          src={props.codeSrc}
          // The words beside it say what it is, and nobody can listen to a code.
          alt=''
          width={132}
          height={132}
          unoptimized
          loading='eager'
          // White in both schemes, and before it has come: a camera needs the ground.
          className='size-33 shrink-0 rounded-xl bg-white'
        />
        <div className='grid gap-1'>
          <p className='text-body font-semibold'>{props.scanTitle}</p>
          <p className='text-callout text-muted-foreground'>{props.scanLine}</p>
        </div>
      </div>
      <div role='group' aria-labelledby={id}>
        <p id={id} className={cn(HEADING, 'px-1')}>
          {props.heading}
        </p>
        <div className={GROUP}>
          {props.file === undefined ? null : (
            <ActionRow
              icon={Download01Icon}
              title={props.file.label}
              line={props.file.line}
              render={<a href={props.file.href} rel='noopener noreferrer' />}
            />
          )}
          <ActionRow
            icon={Copy01Icon}
            title={props.copyLabel}
            line={props.copyLine}
            render={<button type='button' onClick={() => void copy()} />}
          />
        </div>
      </div>
      <Footnote>{props.footnote}</Footnote>
    </ResponsivePopoverBody>
  )
}
