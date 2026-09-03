/**
 * The canonical shape.
 *
 * This is what every feed variant is mapped onto by the parser, and it is the only shape anything downstream sees:
 * the database, the interface, the public API and the CLI all speak it. The types inferred here are the types the
 * rest of the monorepo uses — nothing re-declares an App or a Version.
 *
 * The schemas are strict on purpose. By the time anything is validated, normalisation has already dropped unknown
 * keys, coerced sizes to integers, turned dates into ISO strings and screenshots into objects. A schema that
 * accepted the raw forms would let a variant leak past the parser boundary, and then every consumer would have to
 * know about it.
 */
import { z } from 'zod'
import { CATEGORIES } from './categories.ts'

/**
 * `oklch(L C H)` - what `parseTint` produces. Feeds publish hex; it is canonicalised at the parser boundary, so
 * nothing past that point carries a hex colour and the shape matches the token stylesheet.
 */
const tint = z.string().regex(/^oklch\([\d.]+ [\d.]+ [\d.]+\)$/, 'a tint must be oklch(L C H)')

/** An ISO 8601 instant. Dates are strings because this shape is serialised into a database, a cache and an API. */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/, {
  message: 'a date must be a full ISO instant'
})

const url = z.string().url()

/**
 * Undocumented localisation, kept rather than dropped: several sources carry `localizedDescriptions` and friends,
 * and throwing them away would lose the only translation some apps have. Display uses `base` or `en`.
 */
const localized = z.record(z.string(), z.record(z.string(), z.string()))

export const DEVICES = ['iphone', 'ipad'] as const

export const screenshotSchema = z
  .object({
    device: z.enum(DEVICES),
    url,
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional()
  })
  .strict()

export const permissionsSchema = z
  .object({
    entitlements: z.array(z.string()).default([]),
    privacy: z.record(z.string(), z.string()).default({})
  })
  .strict()

export const versionSchema = z
  .object({
    version: z.string().min(1),
    date: isoDate,
    downloadURL: url,
    size: z.number().int().nonnegative(),
    localizedDescription: z.string().optional(),
    minOSVersion: z.string().optional(),
    maxOSVersion: z.string().optional(),
    buildVersion: z.string().optional(),
    sha256: z.string().optional(),
    /** Present only when the feed said so or the URL made it unambiguous; see `versionKind`. */
    kind: z.enum(['pal', 'ipa']).optional(),
    assetURLs: z.record(z.string(), url).optional(),
    marketplaceID: z.string().optional()
  })
  .strict()

export const appSchema = z
  .object({
    bundleIdentifier: z.string().min(1),
    name: z.string().min(1),
    developerName: z.string().optional(),
    subtitle: z.string().optional(),
    localizedDescription: z.string().optional(),
    iconURL: url.optional(),
    tintColor: tint.optional(),
    category: z.enum(CATEGORIES),
    screenshots: z.array(screenshotSchema).default([]),
    versions: z.array(versionSchema).default([]),
    appPermissions: permissionsSchema.optional(),
    beta: z.boolean().optional(),
    marketplaceID: z.string().optional(),
    website: url.optional(),
    patreonURL: url.optional(),
    localized: localized.optional()
  })
  .strict()

export const newsSchema = z
  .object({
    identifier: z.string().min(1),
    title: z.string().min(1),
    caption: z.string().optional(),
    date: isoDate,
    tintColor: tint.optional(),
    imageURL: url.optional(),
    url: url.optional(),
    appID: z.string().optional(),
    notify: z.boolean().optional(),
    localized: localized.optional()
  })
  .strict()

export const sourceSchema = z
  .object({
    /** The normalised source id, always derived from the URL the feed was fetched from. */
    id: z.string().min(1),
    name: z.string().min(1),
    subtitle: z.string().optional(),
    description: z.string().optional(),
    iconURL: url.optional(),
    headerURL: url.optional(),
    website: url.optional(),
    patreonURL: url.optional(),
    tintColor: tint.optional(),
    /** What the feed claimed its own URL was, kept for display when it disagrees with where we fetched it. */
    sourceURL: url.optional(),
    featuredApps: z.array(z.string()).optional(),
    localized: localized.optional()
  })
  .strict()

export type Screenshot = z.infer<typeof screenshotSchema>
export type Permissions = z.infer<typeof permissionsSchema>
export type Version = z.infer<typeof versionSchema>
export type App = z.infer<typeof appSchema>
export type News = z.infer<typeof newsSchema>
export type Source = z.infer<typeof sourceSchema>
export type Device = (typeof DEVICES)[number]
