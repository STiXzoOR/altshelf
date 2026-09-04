import { describe, expect, it } from 'vitest'
import { repository } from '@/data/repository'

describe('the catalogue repository', () => {
  it('answers every question a storefront asks', () => {
    // The seam's whole surface. A sixth method is a decision rather than an addition: it is what a second
    // implementation would have to satisfy, and what a page is allowed to depend on.
    expect(Object.keys(repository()).toSorted()).toEqual(['app', 'listings', 'news', 'source', 'versions'])
  })
})
