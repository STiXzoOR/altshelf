/**
 * The command table.
 *
 * This is not a barrel: it is the dispatcher's routing table, and every entry is a deliberate decision that this
 * name is part of the CLI's contract. Adding a module under `commands/` does not make it a command.
 */
import { app } from './commands/app.ts'
import { build } from './commands/build.ts'
import { news } from './commands/news.ts'
import { validate } from './commands/validate.ts'
import type { Command } from './dispatcher.ts'

export const COMMANDS: ReadonlyMap<string, Command> = new Map<string, Command>([
  ['app', app],
  ['build', build],
  ['news', news],
  ['validate', validate]
])
