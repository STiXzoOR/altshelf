'use client'

import { Item, ItemContent } from '@altshelf/ui/components/item'
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle
} from '@altshelf/ui/components/responsive-dialog'
import type { SegmentedOption } from '@/components/storefront/segmented'
import { StoreSwitch } from '@/components/storefront/store-switch'
import { ThemeToggle } from '@/components/storefront/theme-toggle'
import type { StoreFilter } from '@/hooks/use-store'

/**
 * What a phone gets instead of a footer and a sidebar: appearance, the store, the source's own links, and the one
 * line that explains what the clients actually do.
 *
 * It is laid out as iOS Settings lays out a sheet: each choice under its own small label, in its own group, with
 * the segmented control across the full width. The store is here because a phone has no sidebar to carry the
 * switch, and a hub page — unlike a source's front, which puts one under its hero — offered no way to choose one.
 *
 * The note is the dialog's description, so a reader hears it when the sheet opens rather than finding it at the
 * bottom. A source that published no links renders no About section rather than an empty one, because a heading
 * over nothing is a promise of content that is not there.
 */
/** A source's own links — its website, its feed. Outbound by definition, so these are anchors and not routes. */
export interface SettingsLink {
  href: string
  label: string
}

interface SettingsChoice<Value extends string> {
  label: string
  options: readonly SegmentedOption<Value>[]
}

interface SettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  appearance: SettingsChoice<'system' | 'light' | 'dark'>
  /** The store switch. Given by the hub's chrome, whose pages have nowhere else to put it on a phone. */
  store?: SettingsChoice<StoreFilter> | undefined
  /** What the stores do, in the caller's words. */
  note: string
  aboutHeading?: string
  links?: readonly SettingsLink[]
}

interface GroupProps {
  label: string
  children: React.ReactNode
}

/** One labelled group, as iOS Settings draws them: the label small and quiet above the control. */
function Group(props: GroupProps) {
  return (
    <div data-slot='settings-sheet-group' className='flex flex-col gap-2'>
      <p
        data-slot='settings-sheet-label'
        className='px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase'
      >
        {props.label}
      </p>
      {props.children}
    </div>
  )
}

export function SettingsSheet(props: SettingsSheetProps) {
  const links = props.links ?? []

  return (
    <ResponsiveDialog open={props.open} onOpenChange={props.onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{props.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription data-slot='settings-sheet-note'>{props.note}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className='flex flex-col gap-5'>
          <Group label={props.appearance.label}>
            <ThemeToggle label={props.appearance.label} options={props.appearance.options} />
          </Group>

          {props.store === undefined ? null : (
            <Group label={props.store.label}>
              <StoreSwitch label={props.store.label} options={props.store.options} />
            </Group>
          )}

          {links.length === 0 || props.aboutHeading === undefined ? null : (
            <section data-slot='settings-sheet-about'>
              <Group label={props.aboutHeading}>
                <div className='flex flex-col gap-1'>
                  {links.map((link) => (
                    <Item
                      key={link.href}
                      variant='muted'
                      size='sm'
                      render={<a href={link.href} rel='noopener noreferrer' />}
                    >
                      <ItemContent>{link.label}</ItemContent>
                    </Item>
                  ))}
                </div>
              </Group>
            </section>
          )}
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
