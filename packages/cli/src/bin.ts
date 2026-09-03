#!/usr/bin/env node
/**
 * The `altshelf` binary. The only place in the package that touches the real world.
 *
 * Everything below this file takes an `Io`; this is where the real filesystem, network and clock are wired in, so
 * that every command stays testable.
 */
import { execFile } from 'node:child_process'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { promisify } from 'node:util'
import { COMMANDS } from './commands.ts'
import { createDispatcher } from './dispatcher.ts'
import type { Io } from './io.ts'

const version = (createRequire(import.meta.url)('../package.json') as { version: string }).version

const io: Io = {
  cwd: process.cwd(),
  env: process.env,
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  fetch: globalThis.fetch,
  now: () => new Date(),
  exec: (command, args) => promisify(execFile)(command, [...args], { maxBuffer: 64 * 1024 * 1024 }),
  fs: {
    read: async (path) => new Uint8Array(await readFile(path)),
    readText: (path) => readFile(path, 'utf8'),
    write: async (path, contents) => {
      await writeFile(path, contents)
    },
    exists: async (path) => {
      try {
        await readFile(path)
        return true
      } catch {
        return false
      }
    },
    list: (path) => readdir(path),
    walk: async (path) => {
      try {
        const entries = await readdir(path, { recursive: true, withFileTypes: true })
        return entries
          .filter((entry) => entry.isFile())
          .map(
            (entry) =>
              `${entry.parentPath.slice(path.length).replace(/^\//, '')}${entry.parentPath.length > path.length ? '/' : ''}${entry.name}`
          )
      } catch {
        return []
      }
    },
    mkdir: async (path) => {
      await mkdir(path, { recursive: true })
    },
    remove: async (path) => {
      await rm(path, { recursive: true, force: true })
    }
  }
}

process.exitCode = await createDispatcher(COMMANDS, version).run(process.argv.slice(2), io)
