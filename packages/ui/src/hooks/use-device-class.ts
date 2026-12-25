'use client'

import { useMediaQuery } from 'usehooks-ts'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { DESKTOP_QUERY, type DeviceClass, PHONE_QUERY } from '@altshelf/ui/lib/device-class'

/** What `useDeviceClass` says on the server, and in the render that takes over its markup. */
export const SERVED_DEVICE: DeviceClass = 'tablet'

/**
 * Which device the reader holds, by its size and its pointer and never by its name.
 *
 * It replaces the registry's `use-mobile`, whose one line at 768px puts an iPhone's sheet on an iPad in portrait and a
 * dialog on an iPhone on its side.
 */
export function useDeviceClass(): DeviceClass {
  // The server has no screen, so the render that hydrates agrees with it and the answer comes on mount. What arrives later
  // has it from the start, and a popover that opens as it mounts opens in the right shell.
  const options = { initializeWithValue: useBody() !== undefined }
  const isPhone = useMediaQuery(PHONE_QUERY, options)
  const isDesktop = useMediaQuery(DESKTOP_QUERY, options)

  if (isPhone) {
    return 'phone'
  }
  return isDesktop ? 'desktop' : SERVED_DEVICE
}
