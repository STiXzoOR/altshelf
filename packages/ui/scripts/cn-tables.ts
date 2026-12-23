/**
 * Compiles the tables `cn` merges classes with, from Tailwind's own classes and `cn-config.ts`.
 *
 * Every class group is kept, not only the ones in use today, so a class nobody has written yet merges correctly the day
 * somebody does and the tables change only when the configuration or the package does. The stylesheet is not read:
 * what `cn` has to know beyond Tailwind is written down in the configuration.
 */
import { build } from 'cn/build'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

const packageRoot = join(import.meta.dirname, '..')

/** Writes the tables to `out`, as a TypeScript module or a JavaScript one by its extension. */
export async function compileTables(out: string): Promise<void> {
  await build({ cwd: packageRoot, config: 'scripts/cn-config.ts', css: false, full: true, out })
}

if (process.argv[1]?.endsWith('cn-tables.ts')) {
  const out = join(packageRoot, 'src/lib/cn-tables.ts')
  await compileTables(out)
  // Held to the same rules as a file written by hand, so neither the linter nor the formatter needs an exception.
  await run('pnpm', ['exec', 'oxlint', '--fix', out], { cwd: packageRoot })
  await run('pnpm', ['exec', 'oxfmt', out], { cwd: packageRoot })
  console.log('compiled src/lib/cn-tables.ts')
}
