import type { SourceDetail } from '../types.ts'

/** Implemented in Task 31, under `use cache` with the `source:<slug>` tag. */
export function sourceOf(_slug: string): Promise<SourceDetail | null> {
  throw new Error('not implemented')
}
