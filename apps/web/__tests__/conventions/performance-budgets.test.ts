import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))

const KB = 1024

interface TimingBudget {
  metric: string
  budget: number
}

interface ResourceBudget {
  resourceType: string
  budget: number
}

/**
 * Lighthouse 12 removed the `performance-budget` and `timing-budget` audits, so `budgets.json` no longer enforces
 * anything on its own — the numbers have to be asserted through audits that still exist. That leaves the same
 * budgets written in two files, which is exactly the shape that drifts. This test is why it cannot.
 *
 * Both files carry spec §7.10. Milestone 5 reconciles them when real routes exist.
 */
describe('performance budgets', () => {
  const assertions = () => read('lighthouserc.json').ci.assert.assertions
  const budget = () => read('budgets.json')[0]

  const timing = (metric: string) => budget().timings.find((entry: TimingBudget) => entry.metric === metric)?.budget
  const resource = (type: string) =>
    budget().resourceSizes.find((entry: ResourceBudget) => entry.resourceType === type)?.budget

  it('asserts the same timings lighthouse budgets declare', () => {
    for (const metric of ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time']) {
      expect(timing(metric), `budgets.json declares ${metric}`).toBeTypeOf('number')
      expect(assertions()[metric], metric).toEqual(['error', { maxNumericValue: timing(metric) }])
    }
  })

  it('asserts the same resource sizes, converted from the kilobytes budgets.json uses', () => {
    for (const type of ['image', 'script']) {
      expect(resource(type), `budgets.json declares ${type}`).toBeTypeOf('number')
      expect(assertions()[`resource-summary:${type}:size`], type).toEqual([
        'error',
        { maxNumericValue: resource(type) * KB }
      ])
    }
  })

  // Both audits were removed in Lighthouse 12; asserting them fails the run with "is not a known audit".
  it('does not assert the budget audits Lighthouse no longer ships', () => {
    expect(assertions()).not.toHaveProperty('performance-budget')
    expect(assertions()).not.toHaveProperty('timing-budget')
  })
})
