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
import * as z from 'zod'
import { CATEGORIES } from './categories.ts'
import { parseTint } from './colors.ts'

/**
 * What `parseTint` produces. Feeds publish hex; it is canonicalised at the parser boundary, so nothing past that
 * point carries a hex colour and the shape matches the token stylesheet.
 *
 * Validated by running the canonicaliser rather than by a second regex describing its output: one definition of
 * what a tint is, and it cannot drift from what actually produces them.
 */
const tint = z.string().refine((value) => parseTint(value) === value, {
  error: 'a tint must be canonical oklch, as parseTint produces'
})

/**
 * An ISO 8601 instant in UTC, which is what `toIsoInstant` produces.
 *
 * Strings rather than `Date`, because this shape is serialised into a database, a cache and a public API, and a
 * `Date` survives none of those round trips unchanged. zod validates the calendar as well as the shape.
 */
const isoDate = z.iso.datetime()

/** zod 4 exposes these as top-level validators; `z.string().url()` is the deprecated spelling. */
const url = z.url()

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
    width: z.int().positive().optional(),
    height: z.int().positive().optional()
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
    size: z.int().nonnegative(),
    localizedDescription: z.string().optional(),
    minOSVersion: z.string().optional(),
    maxOSVersion: z.string().optional(),
    buildVersion: z.string().optional(),
    sha256: z.string().optional(),
    /** Set only where the rest of the source settled what the link leaves open (`settleKinds`); ask `versionKind`. */
    kind: z.enum(['pal', 'ipa']).optional(),
    assetURLs: z.record(z.string(), url).optional(),
    marketplaceID: z.string().optional()
  })
  .strict()

/** What a patron has to give to download the app. Meeting any one is enough, and none at all means any paid pledge. */
export const patreonSchema = z
  .object({
    pledge: z.number().optional(),
    currency: z.string().optional(),
    benefit: z.string().optional(),
    tiers: z.array(z.string()).optional()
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
    patreon: patreonSchema.optional(),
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
    /** The feed's own claim to carry adult apps. A claim, which a reviewer's flag is separate from. */
    nsfw: z.boolean().optional(),
    localized: localized.optional()
  })
  .strict()

export type Screenshot = z.infer<typeof screenshotSchema>
export type Permissions = z.infer<typeof permissionsSchema>
export type Version = z.infer<typeof versionSchema>
export type Patreon = z.infer<typeof patreonSchema>
export type App = z.infer<typeof appSchema>
export type News = z.infer<typeof newsSchema>
export type Source = z.infer<typeof sourceSchema>
export type Device = (typeof DEVICES)[number]
