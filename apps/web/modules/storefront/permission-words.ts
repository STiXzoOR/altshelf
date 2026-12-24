/**
 * The words for what an app may ask its reader for, by the key of its usage description. Several keys are one question to
 * the person who is asked. A key that is not here is not named on a page.
 */
const PERMISSION_KEYS = {
  NFCReaderUsageDescription: 'nfc',
  NSAlarmKitUsageDescription: 'alarms',
  NSAppleMusicUsageDescription: 'music',
  NSAudioCaptureUsageDescription: 'audioRecording',
  NSBluetoothAlwaysUsageDescription: 'bluetooth',
  NSBluetoothPeripheralUsageDescription: 'bluetooth',
  NSCalendarsFullAccessUsageDescription: 'calendars',
  NSCalendarsUsageDescription: 'calendars',
  NSCalendarsWriteOnlyAccessUsageDescription: 'calendars',
  NSCameraUsageDescription: 'camera',
  NSContactsUsageDescription: 'contacts',
  NSFaceIDUsageDescription: 'faceId',
  NSFocusStatusUsageDescription: 'focus',
  NSGKFriendListUsageDescription: 'gameCentreFriends',
  NSHealthClinicalHealthRecordsShareUsageDescription: 'health',
  NSHealthShareUsageDescription: 'health',
  NSHealthUpdateUsageDescription: 'health',
  NSHomeKitUsageDescription: 'home',
  NSLocalNetworkUsageDescription: 'localNetwork',
  NSLocationAlwaysAndWhenInUseUsageDescription: 'location',
  NSLocationAlwaysUsageDescription: 'location',
  NSLocationUsageDescription: 'location',
  NSLocationWhenInUseUsageDescription: 'location',
  NSMicrophoneUsageDescription: 'microphone',
  NSMotionUsageDescription: 'motion',
  NSNearbyInteractionAllowOnceUsageDescription: 'nearby',
  NSNearbyInteractionUsageDescription: 'nearby',
  NSNotificationsUsageDescription: 'notifications',
  NSPhotoLibraryAddUsageDescription: 'photos',
  NSPhotoLibraryUsageDescription: 'photos',
  NSRemindersFullAccessUsageDescription: 'reminders',
  NSRemindersUsageDescription: 'reminders',
  NSScreenCaptureUsageDescription: 'screenRecording',
  NSSiriUsageDescription: 'siri',
  NSSpeechRecognitionUsageDescription: 'speech',
  NSUserNotificationUsageDescription: 'notifications',
  NSUserNotificationsUsageDescription: 'notifications',
  NSUserTrackingUsageDescription: 'tracking'
} as const satisfies Readonly<Record<string, string>>

type PermissionWord = (typeof PERMISSION_KEYS)[keyof typeof PERMISSION_KEYS]

const isNamed = (key: string): key is keyof typeof PERMISSION_KEYS => Object.hasOwn(PERMISSION_KEYS, key)

/** What to say for the keys an app has, each once, in the caller's words. */
export function permissionsOf(
  privacy: Readonly<Record<string, string>>,
  words: (key: PermissionWord) => string
): readonly string[] {
  return [
    ...new Set(
      Object.keys(privacy)
        .filter(isNamed)
        .map((key) => PERMISSION_KEYS[key])
    )
  ].map((key) => words(key))
}
