/**
 * Obviously-fake values for the five secrets `env.ts` refuses to boot without.
 *
 * `env.ts` validates the moment it is imported, and every project whose tests reach the data layer or a route
 * handler imports it transitively. Without this the suite would only run for someone holding a real GitHub App
 * key. Called from both setup files and from `vitest.config.mts`, which needs it earlier still: the Storybook
 * project's plugin loads `next.config.ts` while the projects are still being set up.
 *
 * `??=`, never `=`, so a shell that already carries a developer's own values keeps them. Vitest does not load
 * `.env.local` the way Next does, but a variable exported in the shell reaches it, and silently replacing one is
 * how a test starts passing against something other than what the developer thought they were running.
 */
export function stubSecrets(): void {
  process.env.DATABASE_URL ??= 'postgres://reader:secret@db.example.invalid/altshelf'
  process.env.CRON_SECRET ??= 'test-cron-secret-'.padEnd(32, 'x')
  process.env.GITHUB_APP_ID ??= '1'
  process.env.GITHUB_APP_INSTALLATION_ID ??= '2'
  // Shaped like a key and not one: the schema checks the PEM header, and nothing in the suite signs anything.
  process.env.GITHUB_APP_PRIVATE_KEY ??= '-----BEGIN RSA PRIVATE KEY-----\nnot-a-key\n-----END RSA PRIVATE KEY-----'
}
