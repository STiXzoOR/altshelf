/**
 * Routes `altshelf <command>` to the module that implements it.
 *
 * Commands are looked up in a table rather than by building an import path from the argument, because the argument
 * comes from a shell and turning it into a module specifier is how a path traversal starts.
 */
import { EXIT, type ExitCode, type Io, UsageError } from './io.ts'

export interface Command {
  readonly summary: string
  run(argv: readonly string[], io: Io): Promise<ExitCode> | ExitCode
}

export interface Dispatcher {
  readonly commands: ReadonlyMap<string, Command>
  run(argv: readonly string[], io: Io): Promise<ExitCode>
}

export function usage(commands: ReadonlyMap<string, Command>): string {
  const width = Math.max(...[...commands.keys()].map((name) => name.length))
  const lines = [...commands].map(([name, command]) => `  ${name.padEnd(width)}  ${command.summary}`)
  return `usage: altshelf <command> [options]\n\ncommands:\n${lines.join('\n')}\n`
}

export function createDispatcher(commands: ReadonlyMap<string, Command>, version: string): Dispatcher {
  return {
    commands,

    async run(argv, io) {
      const [name, ...rest] = argv

      if (name === undefined) {
        io.stderr(usage(commands))
        return EXIT.usage
      }

      if (name === '--help' || name === '-h' || name === 'help') {
        io.stdout(usage(commands))
        return EXIT.ok
      }

      if (name === '--version' || name === '-v') {
        io.stdout(`${version}\n`)
        return EXIT.ok
      }

      const command = commands.get(name)
      if (command === undefined) {
        io.stderr(`unknown command: ${name}\n${usage(commands)}`)
        return EXIT.usage
      }

      try {
        return await command.run(rest, io)
      } catch (error) {
        if (error instanceof UsageError) {
          io.stderr(`${error.message}\n`)
          return EXIT.usage
        }
        io.stderr(`${error instanceof Error ? error.message : String(error)}\n`)
        return EXIT.failed
      }
    }
  }
}
