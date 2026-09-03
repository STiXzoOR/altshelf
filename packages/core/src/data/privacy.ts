// Adapted from therealFoxster/altsource-viewer (MIT). Icon names refer to Hugeicons. See THIRD_PARTY.md.
/** Static dictionary: key to the plain-English description shown instead of the raw identifier. */
export interface PrivacyEntry {
  name?: string
  icon: string
}

export const PRIVACY: Record<string, PrivacyEntry> = {
  NSAppleMusicUsageDescription: {
    icon: 'MusicNote01Icon'
  },
  NSBluetoothAlwaysUsageDescription: {
    name: 'Bluetooth',
    icon: 'BluetoothIcon'
  },
  NSBluetoothPeripheralUsageDescription: {
    name: 'Bluetooth (Peripherals)',
    icon: 'BluetoothIcon'
  },
  NSContactsUsageDescription: {
    icon: 'ContactIcon'
  },
  NSCameraUsageDescription: {
    icon: 'Camera01Icon'
  },
  NSFaceIDUsageDescription: {
    name: 'Face ID',
    icon: 'FaceIdIcon'
  },
  NSLocalNetworkUsageDescription: {
    icon: 'Globe02Icon'
  },
  NSLocationWhenInUseUsageDescription: {
    name: 'Location (When Using)',
    icon: 'Location01Icon'
  },
  NSMicrophoneUsageDescription: {
    icon: 'Mic01Icon'
  },
  NSPhotoLibraryUsageDescription: {
    name: 'Photos',
    icon: 'Image01Icon'
  },
  NSPhotoLibraryAddUsageDescription: {
    name: 'Photos (Add)',
    icon: 'ImageAdd01Icon'
  },
  NSUserTracking: {
    icon: 'EyeIcon'
  },
  NSHomeKitUsageDescription: {
    name: 'HomeKit',
    icon: 'Home01Icon'
  }
}
