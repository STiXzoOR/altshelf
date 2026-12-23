import {
  ComputerIcon,
  ContainerIcon,
  FeatherIcon,
  Layers01Icon,
  SmartPhone01Icon,
  Store01Icon
} from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import type { StoreFilter } from '@/modules/shell/preferences'

/**
 * The glyph beside each store in the switch, the way `apps.apple.com` puts a device beside iPhone, iPad and Mac.
 *
 * The choice is which client the reader installs with, and the glyph is what that client is: a marketplace for
 * AltStore PAL, a computer for AltStore Classic, which refreshes through one, a phone for SideStore, which
 * refreshes on the device itself, a quill for Feather, which signs with the reader's own certificate, a container for
 * LiveContainer, which runs other apps inside itself, and every layer for all of them. Kept beside the preferences
 * rather than in a chrome, because every list of stores draws the same rows (`store-options.ts`).
 */
export const STORE_ICONS: Record<StoreFilter, IconSvgElement> = {
  all: Layers01Icon,
  pal: Store01Icon,
  classic: ComputerIcon,
  sidestore: SmartPhone01Icon,
  feather: FeatherIcon,
  livecontainer: ContainerIcon
}
