/**
 * What the `data` project needs before its first import.
 *
 * Its tests drive real queries through `data/db/*`, and every one of those reads the handle from
 * `data/database.ts`, which reads `env`. So this project needs the secrets too — with its own file rather than the
 * jsdom project's, which mocks `next-intl` and stubs browser APIs that a Node project has no use for.
 *
 * Skipping validation here instead would be the wrong trade: it would make the suite the one place the rules do
 * not apply, which is the place a mistake survives.
 */
import { stubSecrets } from './helpers/secrets.ts'

stubSecrets()
