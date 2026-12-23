'use client'

import { useTheme } from 'next-themes'
import { Segmented } from '@/components/storefront/segmented'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * Appearance: system, light or dark.
 *
 * next-themes owns the class on the document and the stored value, so this does not touch either. Keeping one
 * owner is what stops the toggle and the boot script disagreeing about what "system" means after the reader has
 * changed their operating system's setting with the tab open.
 */
type ThemeValue = 'system' | 'light' | 'dark'

interface ThemeToggleProps {
  label: string
  options: readonly SegmentedOption<ThemeValue>[]
  className?: string | undefined
}

export function ThemeToggle(props: ThemeToggleProps) {
  const theme = useTheme()

  return (
    <Segmented
      label={props.label}
      value={(theme.theme ?? 'system') as ThemeValue}
      onValueChange={(value) => theme.setTheme(value)}
      options={props.options}
      className={props.className}
    />
  )
}
