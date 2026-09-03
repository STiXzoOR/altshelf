/**
 * A registry entry: a URL, and a reviewer's judgement about it.
 *
 * This is deliberately not a description of a feed. Nothing here is copied from what a source says about itself —
 * a feed claiming to be official is making a claim, and two feeds have been observed claiming the same identifier.
 * What the feed contains is the indexer's business and lives in the database; this file records only what a human
 * decided, plus how the source was found.
 *
 * The unions are exported by name because three other things need exactly the same closed set: the lint, the seed
 * generator, and the JSON Schema that gives an editor autocompletion. A second copy of any of them would drift.
 */
import * as z from 'zod'

/** Spec §5.1. Rank order matters elsewhere — spec §6's canonical listing rule reads it — so keep it descending. */
export const TRUST_VALUES = ['official', 'developer', 'community', 'unverified'] as const

/** Spec §5.1. Three, because these are the three the notice dialog knows how to explain to a visitor. */
export const FLAG_VALUES = ['nsfw', 'tweaked', 'jailbreak'] as const

/**
 * Spec §5.1, extended by ADR 0029.
 *
 * The first ten are the first-party lists and the two routes into this repository. The remaining eight are the
 * third-party directories the source-landscape survey drew from; `ipasearch` alone found 213 of the 287 seeded
 * sources. An origin is provenance and never endorsement: appearing in a directory carries no weight in `trust`.
 */
export const ORIGIN_VALUES = [
  'altstore-classic-trusted',
  'altstore-pal-trusted',
  'altstore-pal-collections',
  'explore-directory',
  'sidestore-default',
  'awesome-altstore',
  'github-topic',
  'github-code-search',
  'submission',
  'seed',
  'ipasearch',
  'zeejb',
  'luh-99',
  'altsource-viewer',
  'onejailbreak',
  'altstore-io',
  'idevicecentral',
  'sidestore-docs'
] as const

export type Trust = (typeof TRUST_VALUES)[number]
export type Flag = (typeof FLAG_VALUES)[number]
export type Origin = (typeof ORIGIN_VALUES)[number]

/** Lowercase letters, digits and interior hyphens. A slug is a public URL segment, so it is permanent. */
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be lowercase letters, digits and hyphens')

/**
 * The field shape on its own, without the cross-field rule below.
 *
 * Exported because the JSON Schema an editor reads is generated from exactly this: a relationship between two fields
 * has no useful JSON Schema form that zod will emit, and the lint is what enforces it anyway.
 */
export const registryEntryObject = z.strictObject({
  /** Present in the files so an editor offers the closed sets; not used at runtime. */
  $schema: z.string().optional(),
  slug,
  url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }),
  trust: z.enum(TRUST_VALUES),
  flags: z.array(z.enum(FLAG_VALUES)),
  origins: z.array(z.enum(ORIGIN_VALUES)).min(1),
  added: z.iso.date(),
  /** `seed`, `submission`, `crawler`, or a maintainer's handle — so a string rather than a closed set. */
  addedBy: z.string().min(1),
  notes: z.string().optional(),
  blocked: z.boolean(),
  blockedReason: z.string().min(1).optional(),
  blockedAt: z.iso.date().optional(),
  /** Entries sharing a group render as one source with several feeds — spec §5.1. */
  group: slug.optional()
})

export const registryEntrySchema = registryEntryObject.check((ctx) => {
  // Blocking is how a source is removed; deleting the file loses the reasoning and lets the crawler re-propose it
  // next week. A block with no reason and no date is a removal with no record, which is the thing being prevented.
  if (ctx.value.blocked) {
    if (ctx.value.blockedReason === undefined) {
      ctx.issues.push({ code: 'custom', input: ctx.value, path: ['blockedReason'], message: 'required when blocked' })
    }
    if (ctx.value.blockedAt === undefined) {
      ctx.issues.push({ code: 'custom', input: ctx.value, path: ['blockedAt'], message: 'required when blocked' })
    }
    return
  }

  // And the inverse, so the record cannot say a source was blocked for a reason while showing it on the site.
  for (const field of ['blockedReason', 'blockedAt'] as const) {
    if (ctx.value[field] !== undefined) {
      ctx.issues.push({ code: 'custom', input: ctx.value, path: [field], message: 'only allowed when blocked' })
    }
  }
})

export type RegistryEntry = z.infer<typeof registryEntrySchema>
