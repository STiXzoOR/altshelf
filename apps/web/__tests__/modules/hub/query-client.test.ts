import { describe, expect, it } from 'vitest'
import { getQueryClient } from '@/modules/hub/query-client'

describe('the query client', () => {
  it('is one client for the browser, so two islands share a cache', () => {
    // jsdom is a browser as far as this is concerned. On the server the opposite holds and a fresh client is made
    // per request, because one shared between requests would serve one visitor's results to another.
    expect(getQueryClient()).toBe(getQueryClient())
  })

  it('does not refetch what the server already rendered', () => {
    // §7.4 hydrates the first page from the server. A client that considered it stale on mount would fetch the
    // same query again before the reader had done anything.
    expect(getQueryClient().getDefaultOptions().queries?.staleTime).toBeGreaterThan(0)
  })
})
