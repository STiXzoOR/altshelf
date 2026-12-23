'use client'

import * as React from 'react'
import { useTheme } from 'next-themes'
import { ArrowRight01Icon, Settings01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { useLocalStorage } from 'usehooks-ts'
import { Icon } from '@altshelf/ui/components/icon'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger
} from '@altshelf/ui/components/responsive-dialog'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { Segmented } from '@/components/storefront/segmented'
import { usePreference } from '@/hooks/use-preference'
import { Link } from '@/i18n/navigation'
import type { SegmentedOption } from '@/modules/shell/options'
import type { SensitiveMode } from '@/modules/shell/preferences'

/**
 * Everything a reader can set, in one sheet (spec §9, redesign §7.5): the appearance, the language, the store, what to
 * do with sensitive artwork, the explanations they have dismissed, and the site's own pages.
 *
 * A phone and an iPad reach it from the store picker, which is in their titles, and a sidebar from its foot. The choices
 * are written by whoever owns them: next-themes the class and its stored value, so the control and the boot script cannot
 * disagree about "system", and the sensitive choice in the two places the boot script reads and writes.
 */
export type Appearance = 'system' | 'light' | 'dark'

export interface SettingsWords {
  title: string
  close: string
  appearance: string
  language: string
  store: string
  sensitive: string
  sensitiveBlur: string
  sensitiveShow: string
  notices: string
  noticesReset: string
  about: string
}

export interface SettingsLocale {
  /** The language's name in itself. */
  label: string
  /** The page the reader is on. */
  href: string
  locale: string
  current: boolean
}

export interface SettingsLink {
  label: string
  href: string
  /** Off this site. */
  external?: boolean
}

interface SettingsSheetProps {
  /** The control that opens it: `SettingsRow`, or a row of the sidebar. */
  trigger: React.ReactElement
  words: SettingsWords
  appearance: readonly SegmentedOption<Appearance>[]
  locales: readonly SettingsLocale[]
  /** The control for the reader's store. */
  store: React.ReactNode
  links: readonly SettingsLink[]
}

const FOCUS = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/30'

/** A row inside a group: a language, a link, the reset. */
const ROW = cn(
  'flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-body hover:bg-muted',
  FOCUS
)

interface SettingsGroupProps {
  title: string
  children: React.ReactNode
}

export function SettingsGroup(props: SettingsGroupProps) {
  return (
    <div data-slot='settings-group' className='flex flex-col gap-2'>
      <h3 data-slot='settings-heading' className='text-callout font-semibold text-muted-foreground'>
        {props.title}
      </h3>
      {props.children}
    </div>
  )
}

interface AppearanceControlProps {
  label: string
  options: readonly SegmentedOption<Appearance>[]
}

export function AppearanceControl(props: AppearanceControlProps) {
  const theme = useTheme()

  return (
    <Segmented
      label={props.label}
      value={props.options.find((option) => option.value === theme.theme)?.value ?? 'system'}
      onValueChange={(value) => theme.setTheme(value)}
      options={props.options}
      surface='panel'
    />
  )
}

function SensitiveControl(props: Pick<SettingsSheetProps, 'words'>) {
  const [mode, setMode] = usePreference<SensitiveMode>('nsfw', 'blur')

  return (
    <Segmented
      label={props.words.sensitive}
      value={mode}
      onValueChange={(value) => {
        setMode(value)
        // The blur is CSS on this attribute, which the boot script sets on the next page and nothing else sets on this.
        document.documentElement.dataset.nsfw = value
      }}
      options={[
        { value: 'blur', label: props.words.sensitiveBlur },
        { value: 'show', label: props.words.sensitiveShow }
      ]}
      surface='panel'
    />
  )
}

function NoticesControl(props: Pick<SettingsSheetProps, 'words'>) {
  const [, , clear] = useLocalStorage<string[]>('notices', [], { initializeWithValue: false })

  return (
    <button type='button' data-slot='settings-notices-reset' className={ROW} onClick={() => clear()}>
      {props.words.noticesReset}
    </button>
  )
}

export function SettingsSheet(props: SettingsSheetProps) {
  const [open, setOpen] = React.useState(false)
  const close = () => setOpen(false)

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger render={props.trigger} />
      {/* Its rows are taller than a phone on its side, where it is a dialog, so it ends inside the screen and scrolls. */}
      <ResponsiveDialogContent
        closeLabel={props.words.close}
        className='sm:max-h-[calc(100dvh-var(--spacing)*8)] sm:grid-rows-[auto_minmax(0,1fr)]'
      >
        <ResponsiveDialogHeader className='ps-6.25 sm:ps-0'>
          <ResponsiveDialogTitle>{props.words.title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        {/* As wide as a segmented control bleeds for its shadow, or that would scroll the sheet sideways. */}
        <ResponsiveDialogBody className='flex flex-col gap-6 px-6.25 pb-6 sm:-mx-2.5 sm:px-2.5 sm:pb-0'>
          <SettingsGroup title={props.words.appearance}>
            <AppearanceControl label={props.words.appearance} options={props.appearance} />
          </SettingsGroup>

          <SettingsGroup title={props.words.language}>
            <ul data-slot='settings-locales' aria-label={props.words.language} className='-mx-3 flex flex-col'>
              {props.locales.map((locale) => (
                <li key={locale.locale}>
                  <Link
                    href={locale.href}
                    locale={locale.locale}
                    lang={locale.locale}
                    prefetch={false}
                    aria-current={locale.current ? 'true' : undefined}
                    className={ROW}
                    onClick={close}
                  >
                    {locale.label}
                    {locale.current ? <Icon icon={Tick02Icon} strokeWidth={2} className='text-primary' /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </SettingsGroup>

          <SettingsGroup title={props.words.store}>{props.store}</SettingsGroup>

          <SettingsGroup title={props.words.sensitive}>
            <SensitiveControl words={props.words} />
          </SettingsGroup>

          <SettingsGroup title={props.words.notices}>
            <div className='-mx-3'>
              <NoticesControl words={props.words} />
            </div>
          </SettingsGroup>

          <SettingsGroup title={props.words.about}>
            <ul data-slot='settings-links' aria-label={props.words.about} className='-mx-3 flex flex-col'>
              {props.links.map((link) => (
                <li key={link.href}>
                  {link.external === true ? (
                    <a href={link.href} rel='noopener noreferrer' className={ROW}>
                      {link.label}
                    </a>
                  ) : (
                    <IntentLink href={link.href} className={ROW} onClick={close}>
                      {link.label}
                    </IntentLink>
                  )}
                </li>
              ))}
            </ul>
          </SettingsGroup>
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

interface SettingsRowProps extends Omit<React.ComponentProps<'button'>, 'children' | 'type'> {
  label: string
}

/** The way here from the store picker, as a card of one row. What opens the sheet hands it its behaviour. */
export function SettingsRow({ label, className, ...props }: SettingsRowProps) {
  return (
    <button
      data-slot='settings-row'
      {...props}
      type='button'
      className={cn(
        'flex min-h-11 w-full shrink-0 items-center gap-3 rounded-3xl border border-border bg-card px-3.5 text-start text-body font-semibold text-foreground hover:bg-muted',
        FOCUS,
        className
      )}
    >
      <Icon icon={Settings01Icon} size={20} strokeWidth={1.8} className='text-muted-foreground' />
      <span className='min-w-0 grow'>{label}</span>
      <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.4} className='text-muted-foreground' />
    </button>
  )
}
