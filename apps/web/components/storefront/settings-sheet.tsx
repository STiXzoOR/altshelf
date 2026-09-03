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
import { ThemeToggle } from '@/components/storefront/theme-toggle'

/**
 * What a phone gets instead of a footer and a sidebar: appearance, the source's own links, and the one line that
 * explains what the clients actually do.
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

interface SettingsAppearance {
  label: string
  options: readonly SegmentedOption<'system' | 'light' | 'dark'>[]
}

interface SettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  appearance: SettingsAppearance
  /** What the stores do, in the caller's words. */
  note: string
  aboutHeading?: string
  links?: readonly SettingsLink[]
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

        <ThemeToggle label={props.appearance.label} options={props.appearance.options} />

        {links.length === 0 || props.aboutHeading === undefined ? null : (
          <section data-slot='settings-sheet-about'>
            <h3 className='mb-2 text-muted-foreground'>{props.aboutHeading}</h3>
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
          </section>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
