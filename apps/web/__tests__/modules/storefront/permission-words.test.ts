import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import german from '@/messages/de.json' with { type: 'json' }
import english from '@/messages/en-GB.json' with { type: 'json' }
import { permissionsOf } from '@/modules/storefront/permission-words'

/** What an app may ask its reader for, named in the reader's language. */
const PRIVACY = {
  NSCameraUsageDescription: 'To scan.',
  NSPhotoLibraryUsageDescription: 'To save.',
  NSPhotoLibraryAddUsageDescription: 'To save.',
  NSScreenCaptureUsageDescription: 'To record.',
  NSAudioCaptureUsageDescription: 'To record.',
  NSUserNotificationsUsageDescription: 'To tell you.',
  NSNotificationsUsageDescription: 'To tell you.',
  NSFallDetectionUsageDescription: 'To help.'
}

const inGerman = createTranslator({ locale: 'de', messages: german, namespace: 'permissions' })
const inEnglish = createTranslator({ locale: 'en-GB', messages: english, namespace: 'permissions' })

describe('what an app may ask for', () => {
  it('is named once each in English, and left out where it has no name', () => {
    expect(permissionsOf(PRIVACY, inEnglish)).toEqual([
      'Camera',
      'Photos',
      'Screen recording',
      'Audio recording',
      'Notifications'
    ])
  })

  it('is named in German for a German reader', () => {
    expect(permissionsOf(PRIVACY, inGerman)).toEqual([
      'Kamera',
      'Fotos',
      'Bildschirmaufnahme',
      'Audioaufnahme',
      'Mitteilungen'
    ])
  })
})
