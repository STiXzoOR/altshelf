import { ComputerIcon, Layers01Icon, SmartPhone01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import type { StoreFilter } from '@/modules/shell/preferences'

/**
 * The glyph beside each store in the switch, the way `apps.apple.com` puts a device beside iPhone, iPad and Mac.
 *
 * The choice is which client the reader installs with, and the glyph is what that client is: a marketplace for
 * AltStore PAL, a computer for AltStore Classic, which refreshes through one, a phone for SideStore, which
 * refreshes on the device itself, and every layer for all of them. Kept beside the preferences rather than in a
 * chrome, because both chromes and the settings sheet draw the same four rows.
 */
export const STORE_ICONS: Record<StoreFilter, IconSvgElement> = {
  all: Layers01Icon,
  pal: Store01Icon,
  classic: ComputerIcon,
  sidestore: SmartPhone01Icon
}
