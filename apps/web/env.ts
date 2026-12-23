/**
 * The five secrets a deployment cannot work without, checked once while the process is still starting.
 *
 * `next.config.ts` imports this file for its side effect, so a build on Vercel without one of them fails in the build
 * log with the variable's name in it. Production is built in Actions, which has none of them (ADR 0044): there the
 * check is `/api/health` on the running site, which `deploy.yml` asks before it ends. The alternative is what spec §10 rules out: a deploy that looks healthy and
 * throws on the first submission six hours later, because nothing had read `GITHUB_APP_PRIVATE_KEY` until then.
 * Every call site reads `env`; a `process.env` lookup in a route or an action is the same half-configured deploy
 * wearing a different shape.
 *
 * It describes nothing public. The `client` block is present and empty on purpose — no secret here may reach the
 * browser, and the next person who needs a public variable has a place to declare it rather than a reason to
 * scatter `NEXT_PUBLIC_` reads through components.
 *
 * The one escape is `SKIP_ENV_VALIDATION=1`, and it is for a machine that does not run the site: continuous
 * integration, the production build in Actions, and a contributor's checkout with no GitHub App of its own. The alternative in both cases is a dummy private key, which is a thing shaped like a credential in a
 * public repository. `parseEnv` deliberately ignores the escape, so the rules stay under test in exactly the
 * environment that skips them.
 */
import { createEnv } from '@t3-oss/env-nextjs'
import * as z from 'zod'

/**
 * A PEM block, which is as much as can be asserted without parsing the key itself.
 *
 * GitHub hands out PKCS#1 (`BEGIN RSA PRIVATE KEY`) and a converted key is PKCS#8 (`BEGIN PRIVATE KEY`), so both
 * are accepted. What this catches is the ordinary mistake: the variable holding a path to the key file, or its
 * fingerprint, instead of the key.
 */
const PEM_PRIVATE_KEY = /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/

/** GitHub's application and installation ids are decimal integers. A slug or a name in one is a mistake. */
const DECIMAL_ID = /^\d+$/

/**
 * Every variable is server-side and every one is required.
 *
 * Nothing is optional and nothing has a default, because a default here is a deployment that half works. The
 * length on `CRON_SECRET` is the one rule that is about strength rather than shape: the cron route is reachable by
 * anyone who guesses the path, so a short secret is a guessable one.
 */
const secrets = {
  /** Where the catalogue's snapshot sits, when it is not beside the deployment's root (ADR 0044). */
  ALTSHELF_SNAPSHOT: z.string().optional(),
  CRON_SECRET: z.string().min(32),
  GITHUB_APP_ID: z.string().regex(DECIMAL_ID),
  GITHUB_APP_PRIVATE_KEY: z.string().regex(PEM_PRIVATE_KEY),
  GITHUB_APP_INSTALLATION_ID: z.string().regex(DECIMAL_ID)
}

/**
 * Which variable an issue is about.
 *
 * The dictionary parser puts the variable's name at the head of the path. It is a plain key here, but the standard
 * allows a `{ key }` segment, so both are unwrapped rather than assuming the shape that happens to be produced.
 */
function variableOf(path: readonly unknown[] | undefined): string {
  const head = path?.[0]
  if (typeof head === 'object' && head !== null && 'key' in head) {
    return String(head.key)
  }
  return String(head)
}

function build(raw: Record<string, string | undefined>, skipValidation: boolean) {
  return createEnv({
    server: secrets,
    client: {},
    runtimeEnv: raw,
    emptyStringAsUndefined: true,
    // Stated rather than sniffed. The library guesses from `typeof window`, which is right in a deployment and
    // wrong under jsdom, where every server module the suite exercises would be told it is in a browser and read
    // an empty schema that accepts anything. Saying so costs the library's "server variable on the client"
    // message and nothing else: Next inlines only `NEXT_PUBLIC_` variables, so a client bundle that imported this
    // finds all five undefined and fails on the validation instead.
    isServer: true,
    skipValidation,
    onValidationError: (issues) => {
      // The library's own error says only "Invalid environment variables" and prints the detail with
      // `console.error`, which is the half a truncated build log loses. The names go in the thrown message
      // instead. The values never do: a rejected secret in a log is a leaked secret.
      const named = issues.map((issue) => `${variableOf(issue.path)} (${issue.message})`)
      throw new Error(`Invalid environment variables: ${named.join(', ')}`)
    }
  })
}

/**
 * Validate one environment and return it, or throw naming what is wrong with it.
 *
 * Exported for the tests, which are the only caller that supplies its own object. It never skips validation, so
 * `SKIP_ENV_VALIDATION` cannot quietly turn the suite into one that asserts nothing.
 */
export function parseEnv(raw: Record<string, string | undefined>) {
  return build(raw, false)
}

/** What this process actually has, read once at import. */
export const env = build(process.env, process.env.SKIP_ENV_VALIDATION === '1')
