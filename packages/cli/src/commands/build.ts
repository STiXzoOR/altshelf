/**
 * `altshelf build` - merge a content tree into the two feeds AltStore fetches.
 *
 * Two outputs, not one filtered view: a Classic client cannot install an ADP and a PAL client cannot install an
 * IPA, so each feed carries only the apps that have a version its clients can actually use.
 */
import { buildOutput, ContentError, fillScreenshotDimensions, loadTree, type OutputName, OUTPUTS } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { EXIT, type Io } from '../io.ts'

const OUT_DIR = 'dist'
/** The two trees a content tree may reference with a relative URL. */
const ASSET_DIRS = ['assets', 'public'] as const

/**
 * Copies the referenced trees into the output.
 *
 * A feed whose URLs resolve against `baseURL` is only correct if the files are actually published there. Building
 * the JSON without the assets produces a feed that validates and then 404s on a device.
 */
async function copyAssets(io: Io): Promise<number> {
  let copied = 0
  for (const directory of ASSET_DIRS) {
    for (const relative of await io.fs.walk(`${io.cwd}/${directory}`)) {
      const to = `${OUT_DIR}/${directory}/${relative}`
      await io.fs.mkdir(`${io.cwd}/${to.slice(0, to.lastIndexOf('/'))}`)
      await io.fs.write(`${io.cwd}/${to}`, await io.fs.read(`${io.cwd}/${directory}/${relative}`))
      copied += 1
    }
  }
  return copied
}

export const build: Command = {
  summary: 'write dist/source.json and dist/source.pal.json from the content tree',

  async run(argv, io: Io) {
    const quiet = argv.includes('--quiet')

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

    await io.fs.mkdir(`${io.cwd}/${OUT_DIR}`)

    const copied = await copyAssets(io)
    if (!quiet && copied > 0) {
      io.stdout(`${OUT_DIR}/  ${copied} asset${copied === 1 ? '' : 's'}\n`)
    }

    for (const name of Object.keys(OUTPUTS) as OutputName[]) {
      const baseURL = typeof tree.meta['baseURL'] === 'string' ? tree.meta['baseURL'] : undefined
      const output = await fillScreenshotDimensions(io, buildOutput(tree, name), baseURL)
      const apps = Array.isArray(output['apps']) ? output['apps'].length : 0
      const file = `${OUT_DIR}/${OUTPUTS[name].file}`

      await io.fs.write(`${io.cwd}/${file}`, `${JSON.stringify(output, null, 2)}\n`)
      if (!quiet) {
        io.stdout(`${file}  ${apps} app${apps === 1 ? '' : 's'}\n`)
      }
    }

    return EXIT.ok
  }
}
