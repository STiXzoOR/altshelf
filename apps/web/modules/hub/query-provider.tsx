'use client'

import type * as React from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { getQueryClient } from '@/modules/hub/query-client'

interface QueryProviderProps {
  children: React.ReactNode
}

export function QueryProvider(props: QueryProviderProps) {
  return <QueryClientProvider client={getQueryClient()}>{props.children}</QueryClientProvider>
}
