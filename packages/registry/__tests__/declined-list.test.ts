import { describe, expect, it } from 'vitest'
import { loadDeclined } from '../src/declined.ts'
import { DECLINED } from '../src/declined-list.ts'

describe('the bundled declined list', () => {
  it('is the declined file, imported rather than read, so a bundled function has it without a folder', async () => {
    // Spec §5.4: a serverless function has no registry folder to read. The submit action still has to refuse a
    // source that was reviewed and declined, so the list travels with the code.
    expect(DECLINED).toEqual(await loadDeclined())
    expect(DECLINED.length).toBeGreaterThan(0)
  })

  it('is validated on the way in, so a malformed entry fails the build and not the first submission', () => {
    for (const entry of DECLINED) {
      expect(entry.id).not.toContain('://')
      expect(entry.reason).not.toBe('')
    }
  })
})
