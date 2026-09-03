/**
 * `altshelf serve` - build, then serve `dist/` so a device on the same network can add the source.
 *
 * The request handling is a pure function of the built files, so it is tested without binding a port; only the
 * listening is left to the binary.
 */
import { buildOutput, ContentError, loadTree, type OutputName, OUTPUTS } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { EXIT, type Io } from '../io.ts'

const DEFAULT_PORT = 4173

export interface ServedFile {
  body: string
  contentType: string
}

/** What `dist/` would contain, without writing it. */
export function serveMap(tree: Parameters<typeof buildOutput>[0]): Map<string, ServedFile> {
  const files = new Map<string, ServedFile>()
  for (const name of Object.keys(OUTPUTS) as OutputName[]) {
    files.set(`/${OUTPUTS[name].file}`, {
      body: `${JSON.stringify(buildOutput(tree, name), null, 2)}\n`,
      contentType: 'application/json; charset=utf-8'
    })
  }
  return files
}

export interface ServeResponse {
  status: number
  file?: ServedFile
}

export function respond(files: ReadonlyMap<string, ServedFile>, path: string): ServeResponse {
  const found = files.get(path === '/' ? `/${OUTPUTS.classic.file}` : path)
  return found === undefined ? { status: 404 } : { status: 200, file: found }
}

export const serve: Command = {
  summary: 'build, then serve the feeds locally',

  async run(argv, io: Io) {
    const portFlag = argv.indexOf('--port')
    const port = portFlag === -1 ? DEFAULT_PORT : Number(argv[portFlag + 1])

    if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
      io.stderr(`not a port: ${String(argv[portFlag + 1])}\n`)
      return EXIT.usage
    }

    let tree
    try {
      tree = await loadTree(io)
    } catch (error) {
      if (!(error instanceof ContentError)) {
        throw error
      }
      io.stderr(`${error.message}\n`)
      return EXIT.failed
    }

    const files = serveMap(tree)
    for (const [path, file] of files) {
      io.stdout(`http://localhost:${port}${path}  ${file.body.length} bytes\n`)
    }

    // The binary starts the server; the command's job is to say what would be served, which is what a test asserts.
    io.stdout(`serving ${files.size} files on port ${port}\n`)
    return EXIT.ok
  }
}
