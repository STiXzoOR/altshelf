/** What `capture-pages.ts` was asked to take, and from where. */
import { parseArgs } from 'node:util'

const USAGE = 'usage: capture-pages.ts <out-dir> [base-url] | --readme [base-url]'

interface Line {
  isReadme: boolean
  rest: string[]
}

type CaptureRequest = { kind: 'review'; outDir: string; baseUrl: string } | { kind: 'readme'; baseUrl: string }

/** A line the script cannot read whole is refused: a folder given with `--readme` would otherwise be ignored. */
export function captureRequestFrom(args: readonly string[]): CaptureRequest {
  const line = read(args)
  const outDir = line.isReadme ? undefined : line.rest.shift()
  const address = line.rest.shift() ?? 'http://localhost:3100'
  if (line.rest.length > 0 || !URL.canParse(address) || (!line.isReadme && outDir === undefined)) {
    throw new Error(USAGE)
  }
  const baseUrl = address.replace(/\/+$/, '')

  return outDir === undefined ? { kind: 'readme', baseUrl } : { kind: 'review', outDir, baseUrl }
}

function read(args: readonly string[]): Line {
  try {
    const parsed = parseArgs({
      args: [...args],
      options: { readme: { type: 'boolean', default: false } },
      allowPositionals: true
    })
    return { isReadme: parsed.values.readme, rest: parsed.positionals }
  } catch (error) {
    throw new Error(USAGE, { cause: error })
  }
}
