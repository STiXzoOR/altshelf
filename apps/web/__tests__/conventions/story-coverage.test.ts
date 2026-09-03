import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * §8.4 makes stories the gallery, the accessibility test and the visual-regression target at once, so a component
 * without one is invisible to three systems rather than to a documentation site.
 *
 * This is a conventions test rather than a review note because the failure mode is silent: a component lands, the
 * suite is green, and nobody notices it was never looked at in dark mode at any width.
 */
const root = join(import.meta.dirname, '../../')

const components = readdirSync(join(root, 'components/storefront'))
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => file.replace(/\.tsx$/, ''))

const stories = new Set(
  readdirSync(join(root, 'stories/storefront'))
    .filter((file) => file.endsWith('.stories.tsx'))
    .map((file) => file.replace(/\.stories\.tsx$/, ''))
)

describe('story coverage', () => {
  it('finds the storefront components at all', () => {
    expect(components.length).toBeGreaterThan(0)
  })

  for (const component of components) {
    it(`${component} has a story`, () => {
      expect(stories.has(component)).toBe(true)
    })
  }

  it('has no story for a component that no longer exists', () => {
    for (const story of stories) {
      expect(components, `${story}.stories.tsx has no component`).toContain(story)
    }
  })
})
