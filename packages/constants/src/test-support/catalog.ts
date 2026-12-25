/**
 * The fixture corpus every storefront test and story renders.
 *
 * One place, so a story and its test show the same app and a reviewer comparing the two is comparing the component
 * rather than the data. The shapes are the view types, never a database row.
 *
 * Between them the three cover every branch a row has: a subtitle and a stored placeholder, neither, and an icon
 * the health check has already failed. The hosts matter too — Delta's artwork is on a host the registry knows, so
 * `next/image` may transform it, and Clip's is not, so it must pass through untouched.
 */
import type { CarrierView, Listing, NewsItemView, SourceView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'

/** Each label as the English catalogue words it, for a component that takes its words as a prop. */
export const LABEL_WORDS: Readonly<Record<Label, string>> = {
  mature: 'Mature',
  tweaked: 'Tweaked build',
  jailbreak: 'Needs a jailbreak',
  beta: 'Beta',
  'pal-only': 'AltStore PAL only',
  patreon: 'Patreon'
}

export const DELTA: Listing = {
  app: {
    bundleId: 'com.rileytestut.Delta',
    name: 'Delta',
    subtitle: 'Classic games, one app',
    developer: 'Riley Testut',
    iconUrl: 'https://raw.githubusercontent.com/example/altsource/main/delta.png',
    iconBlur: 'data:image/jpeg;base64,/9j/2wBDAP//////////////////////////////////////////2wBDAf//',
    category: 'games',
    labels: [],
    tint: 'oklch(0.5 0.2 300)',
    screenshots: [
      {
        url: 'https://raw.githubusercontent.com/example/altsource/main/delta-1.png',
        width: 1170,
        height: 2532,
        device: 'iphone'
      },
      {
        url: 'https://raw.githubusercontent.com/example/altsource/main/delta-2.png',
        width: 1170,
        height: 2532,
        device: 'iphone'
      },
      {
        url: 'https://raw.githubusercontent.com/example/altsource/main/delta-ipad.png',
        width: 2048,
        height: 2732,
        device: 'ipad'
      }
    ]
  },
  kinds: ['ipa']
}

export const CLIP: Listing = {
  app: {
    bundleId: 'com.rileytestut.Clip',
    name: 'Clip',
    subtitle: 'A clipboard that remembers',
    developer: 'Riley Testut',
    iconUrl: 'https://cdn.example.invalid/clip.png',
    category: 'utilities',
    labels: ['pal-only']
  },
  kinds: ['pal']
}

/** No subtitle, no artwork that resolves, and an icon the health check has already failed. */
export const DOLPHIN: Listing = {
  app: {
    bundleId: 'org.dolphin-emu.dolphinios',
    name: 'DolphiniOS',
    developer: 'OatmealDome',
    iconUrl: 'https://cdn.example.invalid/dolphin.png',
    iconHealthy: false,
    category: 'games',
    labels: []
  },
  kinds: ['pal', 'ipa']
}

/** The same app as a pre-release build: the same name, a different bundle id, and the flag that tells them apart. */
export const DELTA_BETA: Listing = {
  app: {
    ...DELTA.app,
    bundleId: 'com.rileytestut.Delta.Beta',
    beta: true,
    labels: ['beta'],
    screenshots: []
  },
  kinds: ['ipa']
}

/** A subtitle and a tint, but no screenshot at all: an editorial card has nothing to show but the icon on the colour. */
export const PROVENANCE: Listing = {
  app: {
    bundleId: 'org.provenance-emu.provenance',
    name: 'Provenance',
    subtitle: 'Multi-system emulator',
    developer: 'Provenance EMU',
    iconUrl: 'https://raw.githubusercontent.com/example/altsource/main/provenance.png',
    category: 'games',
    labels: [],
    tint: 'oklch(0.85 0.17 95)',
    screenshots: []
  },
  kinds: ['pal', 'ipa']
}

export const LISTINGS: readonly Listing[] = [DELTA, CLIP, DOLPHIN]

/** Fifteen rows for a shelf of columns: the five above, three times each, so a story shows a full shelf. */
export const MANY: readonly Listing[] = [DELTA, CLIP, DOLPHIN, DELTA_BETA, PROVENANCE].flatMap((listing, index) =>
  [0, 1, 2].map((copy) => ({
    ...listing,
    app: {
      ...listing.app,
      bundleId: `${listing.app.bundleId}.${index}${copy}`,
      name: `${listing.app.name} ${copy + 1}`
    }
  }))
)

export const NEWS: readonly NewsItemView[] = [
  {
    id: 'delta-1-7',
    title: 'Delta 1.7 brings Nintendo DS support',
    caption: 'Two screens, one app, and a control layout you can move where you like.',
    dateLabel: '2 September 2026',
    pinned: false,
    url: 'https://example.invalid/news/delta-1-7',
    imageUrl: 'https://raw.githubusercontent.com/example/altsource/main/news-delta.png',
    bundleId: 'com.rileytestut.Delta',
    tint: 'oklch(0.55 0.18 290)'
  },
  {
    id: 'pal-open',
    title: 'AltStore PAL is open in France',
    dateLabel: '28 August 2026',
    pinned: false
  }
]

export const STIX: SourceView = {
  slug: 'stix',
  name: 'STiX Apps',
  iconUrl: 'https://raw.githubusercontent.com/example/altsource/main/icon.png',
  trust: 'developer',
  flags: [],
  health: 'healthy',
  appCount: 42,
  website: 'https://example.invalid'
}

/** Unreviewed, flagged, failing its health check, and carrying one app. Every warning at once. */
export const FRINGE: SourceView = {
  slug: 'fringe',
  name: 'Fringe Repo',
  trust: 'unverified',
  flags: ['tweaked', 'nsfw'],
  health: 'unreachable',
  appCount: 1
}

export const SOURCES: readonly SourceView[] = [STIX, FRINGE]

export const CARRIERS: readonly CarrierView[] = [
  {
    source: STIX,
    version: '1.7.1',
    canonical: true,
    labels: [],
    kinds: ['ipa'],
    installHref: '/sources/stix/apps/com.rileytestut.Delta',
    feedUrl: 'https://stix.example/apps.json',
    hasPalApp: false,
    hasOtherApp: true
  },
  {
    source: FRINGE,
    version: '1.6.0',
    canonical: false,
    labels: ['mature', 'tweaked'],
    kinds: ['ipa'],
    installHref: '/sources/fringe/apps/com.rileytestut.Delta',
    feedUrl: 'https://fringe.example/apps.json',
    hasPalApp: false,
    hasOtherApp: true
  }
]
