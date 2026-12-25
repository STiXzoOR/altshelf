import { describe, expect, it } from 'vitest'
import type { PageFacts } from '../../scripts/readme-pictures.ts'
import { settle } from '../../scripts/settle.ts'

const READY: PageFacts = { busy: [], pictures: [] }
const BUSY: PageFacts = { busy: ['browse'], pictures: [] }
const BROKEN: PageFacts = { busy: [], pictures: [{ address: '/gone.png', isLoaded: false, isBroken: true }] }

/** A page that says each of these in turn, and the last for ever. It counts how often it was read. */
function pageSaying(...facts: PageFacts[]) {
  const page = {
    reads: 0,
    evaluate: async () => {
      const said = facts[Math.min(page.reads, facts.length - 1)] ?? READY
      page.reads += 1
      return said
    },
    waitForTimeout: async () => {}
  }
  return page
}

describe('waiting for a page to have everything on screen', () => {
  it('ends once the page has been ready twice in a row', async () => {
    const page = pageSaying(BUSY, READY, READY)

    await settle(page, 'today')

    expect(page.reads).toBe(3)
  })

  it('goes on when a part that was not there yet turns out to be busy', async () => {
    const page = pageSaying(READY, BUSY, READY, READY)

    await settle(page, 'today')

    expect(page.reads).toBe(4)
  })

  it('fails when the page is never ready, and says what it waited for', async () => {
    await expect(settle(pageSaying(BUSY), 'today', 0)).rejects.toThrow(/today still loads: browse/)
  })

  it('fails on a broken picture, and says which', async () => {
    await expect(settle(pageSaying(BROKEN), 'today')).rejects.toThrow(/today has a broken picture: \/gone\.png/)
  })
})
