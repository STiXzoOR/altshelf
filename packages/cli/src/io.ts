/**
 * Everything a command is allowed to touch outside itself.
 *
 * The predecessor's commands reached straight for `process.cwd()`, `fetch`, `Date.now()` and `node:fs`, which made
 * them almost untestable: proving that `sync` skips an unchanged version meant a real network call and a real
 * temporary directory. Every command here takes an `Io` instead, so a test hands it an in-memory filesystem, a
 * fixed clock and an MSW-backed fetch and asserts on what came back.
 *
 * This is the single most important shape in the package. A command that imports `node:fs` directly has broken it.
 */

export interface FileSystem {
  read(path: string): Promise<Uint8Array>
  readText(path: string): Promise<string>
  write(path: string, contents: Uint8Array | string): Promise<void>
  exists(path: string): Promise<boolean>
  /** Names only, not paths, and not recursive. */
  list(path: string): Promise<string[]>
  /** Every file beneath `path`, as paths relative to it. Empty when the directory does not exist. */
  walk(path: string): Promise<string[]>
  mkdir(path: string): Promise<void>
  remove(path: string): Promise<void>
}

export interface Io {
  /** The directory the command was run from. Never `process.cwd()`. */
  cwd: string
  env: Record<string, string | undefined>
  stdout(text: string): void
  stderr(text: string): void
  fetch: typeof globalThis.fetch
  /** The clock. A command that needs today's date asks for it here so a test can fix it. */
  now(): Date
  fs: FileSystem
  /**
   * Runs another program. `release` shells out to `gh`, because reimplementing GitHub's release upload — including
   * its multipart asset endpoint and its auth — to avoid a dependency the maintainer already has would be worse.
   */
  exec(command: string, args: readonly string[]): Promise<{ stdout: string; stderr: string }>
}

/** Exit codes. Anything non-zero stops a workflow, which is the point. */
export const EXIT = {
  ok: 0,
  failed: 1,
  /** The command was called wrongly - a missing flag, an unknown subcommand. */
  usage: 2
} as const

export type ExitCode = (typeof EXIT)[keyof typeof EXIT]

/** Thrown when the caller got the invocation wrong. The dispatcher turns it into usage output and exit 2. */
export class UsageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UsageError'
  }
}
