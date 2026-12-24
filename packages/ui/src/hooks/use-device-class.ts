'use client'

import { useMediaQuery } from 'usehooks-ts'
import { DESKTOP_QUERY, type DeviceClass, PHONE_QUERY } from '@altshelf/ui/lib/device-class'

/** The server has no screen, so the first client render agrees with it and the answer comes on mount. */
const OPTIONS = { initializeWithValue: false }

/**
 * Which device the reader holds, by its size and its pointer and never by its name.
 *
 * It replaces the registry's `use-mobile`, whose one line at 768px puts an iPhone's sheet on an iPad in portrait and a
 * dialog on an iPhone on its side.
 */
export function useDeviceClass(): DeviceClass {
  const isPhone = useMediaQuery(PHONE_QUERY, OPTIONS)
  const isDesktop = useMediaQuery(DESKTOP_QUERY, OPTIONS)

  if (isPhone) {
    return 'phone'
  }
  return isDesktop ? 'desktop' : 'tablet'
}
