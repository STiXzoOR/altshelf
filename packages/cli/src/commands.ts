/**
 * The command table.
 *
 * This is not a barrel: it is the dispatcher's routing table, and every entry is a deliberate decision that this
 * name is part of the CLI's contract. Adding a module under `commands/` does not make it a command.
 */
import { adp } from './commands/adp.ts'
import { app } from './commands/app.ts'
import { build } from './commands/build.ts'
import { checkLinks } from './commands/check-links.ts'
import { federate } from './commands/federate.ts'
import { news } from './commands/news.ts'
import { release } from './commands/release.ts'
import { serve } from './commands/serve.ts'
import { status } from './commands/status.ts'
import { sync } from './commands/sync.ts'
import { validate } from './commands/validate.ts'
import { version } from './commands/version.ts'
import type { Command } from './dispatcher.ts'

export const COMMANDS: ReadonlyMap<string, Command> = new Map<string, Command>([
  ['adp', adp],
  ['app', app],
  ['build', build],
  ['check-links', checkLinks],
  ['federate', federate],
  ['news', news],
  ['release', release],
  ['serve', serve],
  ['status', status],
  ['sync', sync],
  ['validate', validate],
  ['version', version]
])
