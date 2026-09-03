/**
 * An `Io` backed by memory, for tests.
 *
 * Nothing here touches a real disk, a real socket or a real clock, which is what makes a command test fast enough
 * to run on every commit and deterministic enough to trust.
 */
import type { FileSystem, Io } from '../io.ts'

const dirname = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf('/')))

export interface FakeIo extends Io {
  /** Every program the code under test tried to run. */
  execs: { command: string; args: readonly string[] }[]
  /** Everything written to stdout, joined. */
  out(): string
  /** Everything written to stderr, joined. */
  err(): string
  /** The in-memory filesystem, so a test can seed or inspect it directly. */
  files: Map<string, string>
}

export interface FakeIoOptions {
  cwd?: string
  files?: Record<string, string>
  env?: Record<string, string | undefined>
  now?: Date
  fetch?: typeof globalThis.fetch
  /** Programs the test allows, keyed by the command name. Anything else throws. */
  exec?: (command: string, args: readonly string[]) => Promise<{ stdout: string; stderr: string }>
}

export function createFakeIo(options: FakeIoOptions = {}): FakeIo {
  const files = new Map(Object.entries(options.files ?? {}))
  const directories = new Set<string>()
  const stdout: string[] = []
  const stderr: string[] = []
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()

  const fs: FileSystem = {
    async read(path) {
      const contents = files.get(path)
      if (contents === undefined) {
        throw new Error(`ENOENT: ${path}`)
      }
      return encoder.encode(contents)
    },
    async readText(path) {
      const contents = files.get(path)
      if (contents === undefined) {
        throw new Error(`ENOENT: ${path}`)
      }
      return contents
    },
    async write(path, contents) {
      files.set(path, typeof contents === 'string' ? contents : decoder.decode(contents))
      directories.add(dirname(path))
    },
    async exists(path) {
      return files.has(path) || directories.has(path)
    },
    async list(path) {
      const prefix = path.endsWith('/') ? path : `${path}/`
      const names = new Set<string>()
      for (const key of files.keys()) {
        if (!key.startsWith(prefix)) {
          continue
        }
        const rest = key.slice(prefix.length)
        const slash = rest.indexOf('/')
        names.add(slash === -1 ? rest : rest.slice(0, slash))
      }
      return [...names].sort()
    },
    async mkdir(path) {
      directories.add(path)
    },
    async remove(path) {
      files.delete(path)
      directories.delete(path)
    }
  }

  const refuse: typeof globalThis.fetch = (input) => {
    throw new Error(`unexpected network call to ${String(input)} - give createFakeIo a fetch`)
  }

  const fixed = options.now ?? new Date('2026-09-02T00:00:00.000Z')
  const execs: { command: string; args: readonly string[] }[] = []

  return {
    cwd: options.cwd ?? '/repo',
    env: options.env ?? {},
    stdout: (text) => stdout.push(text),
    stderr: (text) => stderr.push(text),
    fetch: options.fetch ?? refuse,
    now: () => new Date(fixed),
    fs,
    files,
    execs,
    exec: async (command, args) => {
      execs.push({ command, args })
      if (options.exec === undefined) {
        throw new Error(`unexpected exec of ${command} - give createFakeIo an exec`)
      }
      return options.exec(command, args)
    },
    out: () => stdout.join(''),
    err: () => stderr.join('')
  }
}
