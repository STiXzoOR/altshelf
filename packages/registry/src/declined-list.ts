/**
 * The declined list as a value, for code that has no folder to read.
 *
 * `declined.ts` reads the file at run time, which is right for the crawler and the lint: they run where the
 * repository is. The submit action runs inside a bundled serverless function (spec §5.4), and a bundled function
 * has no `packages/registry/registry/` to read — so the list is imported here, which makes the bundler carry it,
 * and validated on import so a malformed entry fails the build rather than the first submission.
 */
import raw from '../registry/declined.json' with { type: 'json' }
import { type Declined, declinedSchema } from './declined-schema.ts'

export const DECLINED: readonly Declined[] = declinedSchema.parse(raw)
