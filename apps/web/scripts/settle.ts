import { brokenPictures, type PageFacts, readPage, stillLoading } from './readme-pictures.ts'

/** What this needs of Playwright's page. */
interface ReadablePage {
  evaluate: (read: () => PageFacts) => Promise<PageFacts>
  waitForTimeout: (milliseconds: number) => Promise<void>
}

/** How long a page may take to have everything on screen. */
const PATIENCE = 30_000
const PAUSE = 400

/**
 * Waits until everything on screen is there, and throws when it never is or when an image on it is broken.
 *
 * The browser's own load event and idle network will not do: a publisher's server that hangs over one icon holds both up
 * for good. Two readings have to agree, because a part that fetches is not busy before it has begun.
 */
export async function settle(page: ReadablePage, name: string, patience = PATIENCE): Promise<void> {
  const deadline = Date.now() + patience
  let ready = 0
  let facts = await page.evaluate(readPage)
  while (true) {
    const waiting = stillLoading(facts)
    ready = waiting.length === 0 ? ready + 1 : 0
    if (ready === 2) {
      break
    }
    if (waiting.length > 0 && Date.now() >= deadline) {
      throw new Error(`${name} still loads: ${waiting.join(', ')}`)
    }
    await page.waitForTimeout(PAUSE)
    facts = await page.evaluate(readPage)
  }
  const broken = brokenPictures(facts)
  if (broken.length > 0) {
    throw new Error(`${name} has a broken picture: ${broken.join(', ')}`)
  }
}
