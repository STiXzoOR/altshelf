import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { entryJson } from '../src/entry-json.ts'
import { SOURCES_DIR } from '../src/load.ts'

describe('entryJson', () => {
  it('writes every existing entry byte for byte as the formatter keeps it', async () => {
    // The App commits entry files without a pre-commit hook in front of it, so the writer has to produce what
    // oxfmt would have. Every file in the folder already passes `pnpm format:check`, which makes the folder the
    // test: if the writer disagrees with the formatter on any of them, this is where it shows.
    const names = (await readdir(SOURCES_DIR)).filter((name) => name.endsWith('.json'))
    expect(names.length).toBeGreaterThan(100)
    for (const name of names) {
      const text = await readFile(join(SOURCES_DIR, name), 'utf8')
      expect(entryJson(JSON.parse(text)), name).toBe(text)
    }
  })

  it('keeps an empty array and a short one on one line, and ends with a newline', () => {
    expect(entryJson({ slug: 'a', flags: [], origins: ['submission'] })).toBe(
      '{\n  "slug": "a",\n  "flags": [],\n  "origins": ["submission"]\n}\n'
    )
  })
})
