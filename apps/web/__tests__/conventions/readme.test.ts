import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { README_FILES, weigh } from '../../scripts/readme-pictures.ts'

/** `capture-pages.ts --readme` takes the pictures under fixed names. The README has to ask for exactly those. */
const root = join(import.meta.dirname, '../../../..')
const readme = readFileSync(join(root, 'README.md'), 'utf8')
const folder = join(root, 'docs/readme')
const taken = existsSync(folder) ? readdirSync(folder).filter((file) => file.endsWith('.webp')) : []
const names = README_FILES.map((file) => file.name).toSorted()

describe('the README', () => {
  it('shows every picture the script takes, and no other', () => {
    const shown = [...readme.matchAll(/docs\/readme\/([\w-]+\.webp)/g)].map((match) => match[1] ?? '')

    expect(shown.toSorted()).toEqual(names)
  })

  it('gives each a dark one for a dark page and the light one otherwise', () => {
    const pictures = [...readme.matchAll(/<picture>(.*?)<\/picture>/gs)].map((match) => match[1] ?? '')

    expect(pictures).toHaveLength(names.length / 2)
    for (const picture of pictures) {
      expect(picture).toMatch(/media="\(prefers-color-scheme: dark\)"\s+srcset="docs\/readme\/[\w-]+-dark\.webp"/)
      expect(picture).toMatch(/<img[^>]*src="docs\/readme\/[\w-]+-light\.webp"/s)
      expect(picture).toMatch(/alt="[^"]{20,}"/)
    }
  })

  it('links only to files that are there', () => {
    const links = [...readme.matchAll(/\]\((?!https?:|#)([^)#]+)/g)].map((match) => match[1] ?? '')

    expect(links.length).toBeGreaterThan(0)
    expect(links.filter((link) => !existsSync(join(root, link)))).toEqual([])
  })
})

describe('the pictures of the README that are committed', () => {
  it('are all of them or none', () => {
    expect([[], names]).toContainEqual(taken.toSorted())
  })

  it('are not too heavy together', () => {
    const files = taken.map((name) => ({ name, bytes: statSync(join(folder, name)).size }))

    expect(() => weigh(files)).not.toThrow()
  })
})
