import type { NewsItem } from '../types.ts'

/** Implemented in Task 31, under `use cache` with the `source:<slug>` tag. */
export function newsOf(_slug: string): Promise<readonly NewsItem[]> {
  throw new Error('not implemented')
}
