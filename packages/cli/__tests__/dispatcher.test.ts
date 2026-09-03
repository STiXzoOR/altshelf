import { describe, expect, it } from 'vitest'
import { type Command, createDispatcher, usage } from '../src/dispatcher.ts'
import { EXIT, UsageError } from '../src/io.ts'
import { createFakeIo } from '../src/test-support/fake-io.ts'

const ok: Command = { summary: 'do a thing', run: () => EXIT.ok }
const commands = new Map<string, Command>([['thing', ok]])
const dispatcher = createDispatcher(commands, '1.2.3')

describe('the dispatcher', () => {
  it('routes a known command and returns its exit code', async () => {
    const io = createFakeIo()
    expect(await dispatcher.run(['thing'], io)).toBe(EXIT.ok)
  })

  it('passes the remaining arguments through, and nothing else', async () => {
    let seen: readonly string[] = []
    const spy = new Map<string, Command>([
      [
        'thing',
        {
          summary: 's',
          run: (argv) => {
            seen = argv
            return EXIT.ok
          }
        }
      ]
    ])
    await createDispatcher(spy, '1.2.3').run(['thing', '--flag', 'value'], createFakeIo())
    expect(seen).toEqual(['--flag', 'value'])
  })

  it('reports an unknown command on stderr and exits 2', async () => {
    const io = createFakeIo()
    expect(await dispatcher.run(['nope'], io)).toBe(EXIT.usage)
    expect(io.err()).toContain('unknown command: nope')
    expect(io.out()).toBe('')
  })

  // A shell argument turned into a module specifier is how a path traversal starts; the table is the whole defence.
  it('does not treat a command name as a path', async () => {
    const io = createFakeIo()
    expect(await dispatcher.run(['../../etc/passwd'], io)).toBe(EXIT.usage)
    expect(io.err()).toContain('unknown command')
  })

  it('prints usage to stderr and exits 2 when given nothing', async () => {
    const io = createFakeIo()
    expect(await dispatcher.run([], io)).toBe(EXIT.usage)
    expect(io.err()).toContain('usage: altshelf')
  })

  it.each(['--help', '-h', 'help'])('prints usage to stdout for %s and exits 0', async (flag) => {
    const io = createFakeIo()
    expect(await dispatcher.run([flag], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('usage: altshelf')
  })

  it.each(['--version', '-v'])('prints the version for %s', async (flag) => {
    const io = createFakeIo()
    expect(await dispatcher.run([flag], io)).toBe(EXIT.ok)
    expect(io.out()).toBe('1.2.3\n')
  })

  it('turns a UsageError into exit 2 and a message, not a stack trace', async () => {
    const failing = new Map<string, Command>([
      [
        'thing',
        {
          summary: 's',
          run: () => {
            throw new UsageError('needs a --url')
          }
        }
      ]
    ])
    const io = createFakeIo()
    expect(await createDispatcher(failing, '1').run(['thing'], io)).toBe(EXIT.usage)
    expect(io.err()).toBe('needs a --url\n')
  })

  it('turns any other error into exit 1 and a message', async () => {
    const failing = new Map<string, Command>([
      [
        'thing',
        {
          summary: 's',
          run: () => {
            throw new Error('the network is on fire')
          }
        }
      ]
    ])
    const io = createFakeIo()
    expect(await createDispatcher(failing, '1').run(['thing'], io)).toBe(EXIT.failed)
    expect(io.err()).toBe('the network is on fire\n')
  })

  it('lists every command in its usage, so a new one cannot be undocumented', () => {
    expect(usage(commands)).toContain('thing')
    expect(usage(commands)).toContain('do a thing')
  })
})
