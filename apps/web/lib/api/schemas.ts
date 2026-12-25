/**
 * What the public API answers with, as schemas rather than as prose.
 *
 * Every handler validates its own payload against one of these before serialising, so a field that stopped being
 * returned fails in CI rather than in somebody's client. `/about#api` is generated from the same schemas, which is
 * what stops the documentation describing a field the API does not return.
 */
import { z } from 'zod'
import { LABELS } from '@altshelf/constants/labels'

/** One of a publisher's pictures, as the feed sent it: the size when known, the device when tagged. */
const screenshotSchema = z.object({
  url: z.string(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  device: z.enum(['iphone', 'ipad']).optional()
})

const kindSchema = z.enum(['pal', 'ipa'])

/** One app, as every endpoint lists it. Deliberately the catalogue's own view: one row per bundle id. */
export const listingSchema = z.object({
  bundleId: z.string(),
  name: z.string(),
  /** The line under the name: a lockup is a name and a line (§19.6), and a client drawing one needs both. */
  subtitle: z.string().optional(),
  developer: z.string().optional(),
  /** A pre-release build, which a row marks with a badge. */
  beta: z.boolean().optional(),
  /** The publisher's colour as canonical oklch, for a card on the app's own ground. */
  tint: z.string().optional(),
  iconUrl: z.string().optional(),
  category: z.string().optional(),
  /** What to tell a reader about this copy. `CONTEXT.md` — Label. */
  labels: z.array(z.enum(LABELS)),
  /** Whether `labels` has `mature`, so a client can blur its artwork as the site does. */
  sensitive: z.boolean().optional(),
  /** What a client can install: `pal` for an ADP directory, `ipa` for a signed archive. */
  kinds: z.array(kindSchema),
  /** The three a search card shows (§20.6): the phone's, else the tablet's. The app's page carries them all. */
  screenshots: z.array(screenshotSchema).max(3)
})

/** One publisher, as `/api/v1/sources` lists them. */
export const sourceSchema = z.object({
  slug: z.string(),
  name: z.string(),
  iconUrl: z.string().optional(),
  website: z.string().optional(),
  /** What a reviewer decided about who publishes it. `CONTEXT.md` — Trust. */
  trust: z.enum(['official', 'developer', 'community', 'unverified']),
  flags: z.array(z.enum(['nsfw', 'tweaked', 'jailbreak'])),
  /** Whether it is a mature source, by a reviewer's word or its own, so a client can leave its picture out. */
  sensitive: z.boolean().optional(),
  /** What the last index run found. */
  health: z.enum(['healthy', 'degraded', 'unreachable']),
  appCount: z.number().int().min(0)
})

/** What else is in a source, because most clients refuse the whole of it for one app that is not for them. */
const sourceContents = {
  /** Whether any app in it has a marketplace identifier. AltStore Classic, SideStore and Feather refuse it then. */
  hasPalApp: z.boolean(),
  /** Whether any app in it has none. AltStore PAL refuses it then. */
  hasOtherApp: z.boolean()
}

/** One publisher and everything a client needs to add it, which the list deliberately leaves out. */
export const sourceDetailSchema = sourceSchema.extend({
  subtitle: z.string().optional(),
  description: z.string().optional(),
  /** Where the feed is. Every download AltShelf points at comes from here rather than from us. */
  feedUrl: z.string(),
  ...sourceContents,
  apps: z.array(listingSchema)
})

/** One source that carries an app, as the app endpoint names them. */
export const carrierSchema = z.object({
  slug: z.string(),
  name: z.string(),
  version: z.string().optional(),
  /** Whether this is the listing whose words and artwork the site shows. */
  canonical: z.boolean(),
  /** The carrier's feed address, so a client can install from that source. */
  feedUrl: z.string(),
  ...sourceContents,
  /** What this carrier's copy installs with. The app's own `kinds` are every carrier's between them. */
  kinds: z.array(kindSchema),
  /** The publisher's own archive of the newest version, for a client that installs the app itself. */
  downloadUrl: z.string().optional(),
  /** Bytes, of that version. */
  size: z.number().int().min(0).optional()
})

/** One app as the catalogue knows it: one entry per bundle id, whoever carries it. */
export const appSchema = listingSchema.extend({
  description: z.string().optional(),
  carriers: z.array(carrierSchema)
})

/** Every error the API returns, in one shape, so a client can read a failure without guessing. */
export const errorSchema = z.object({
  error: z.string(),
  /** What was wrong with the request, when the request was the problem. */
  detail: z.string().optional()
})
