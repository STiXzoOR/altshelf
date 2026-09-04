'use client'

import type * as React from 'react'
import { isServer, QueryClient, QueryClientProvider } from '@tanstack/react-query'

/**
 * How long a result is considered fresh.
 *
 * Above zero so the first page the server rendered is not refetched the moment it hydrates — §7.4 hydrates from
 * the server precisely so the first view costs no request. A minute matches the edge cache in front of
 * `/api/v1/search`, so the client and the CDN agree about how stale a search may be.
 */
const FRESH_FOR = 60_000

const make = (): QueryClient => new QueryClient({ defaultOptions: { queries: { staleTime: FRESH_FOR } } })

let browserClient: QueryClient | undefined

/**
 * The client this environment uses.
 *
 * A fresh one per request on the server, because one shared between requests would serve one visitor's results to
 * another. One for the life of the tab in the browser, so two islands share a cache rather than fetching twice.
 */
export function getQueryClient(): QueryClient {
  if (isServer) {
    return make()
  }
  browserClient ??= make()
  return browserClient
}

interface QueryProviderProps {
  children: React.ReactNode
}

export function QueryProvider(props: QueryProviderProps) {
  return <QueryClientProvider client={getQueryClient()}>{props.children}</QueryClientProvider>
}
