import type { CnFunction } from 'cn'
import { createCn } from 'cn/engine'
import tables from '@altshelf/ui/lib/cn-tables'

// Re-exported so consumers define variant maps without their own dependency on class-variance-authority.
export { cva, type VariantProps } from 'class-variance-authority'

/**
 * Joins class names, and keeps the last of two that set the same thing.
 *
 * The tables are compiled ahead of time from Tailwind's own classes and ours, which `scripts/cn-config.ts` names. Built
 * from `cn/config` instead, every page would carry the compiler and that whole configuration.
 */
// Annotated: with no file importing the bare `cn` package, the inferred type could only be named through its
// `dist` path, which `tsc` refuses as non-portable (TS2883).
export const cn: CnFunction = createCn(tables)
