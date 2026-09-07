import { afterEach, describe, expect, it } from 'vitest'
import { snapshotPath } from '@/data/database'

/**
 * The catalogue is a file the deployment carries (ADR 0044), so the only thing to decide is where it is: beside the
 * deployment's root, or wherever a run was told to look.
 */
afterEach(() => {
  delete process.env['ALTSHELF_SNAPSHOT']
})

describe('the snapshot path', () => {
  it('sits beside the working directory by default, which is where the build traces it', () => {
    expect(snapshotPath()).toBe(`${process.cwd()}/catalogue.db`)
  })

  it('is what the environment names when it names one, so a test or a dev server can point elsewhere', () => {
    process.env['ALTSHELF_SNAPSHOT'] = '/tmp/somewhere/else.db'

    expect(snapshotPath()).toBe('/tmp/somewhere/else.db')
  })

  it('ignores an empty name rather than opening the working directory itself', () => {
    process.env['ALTSHELF_SNAPSHOT'] = ''

    expect(snapshotPath()).toBe(`${process.cwd()}/catalogue.db`)
  })
})
