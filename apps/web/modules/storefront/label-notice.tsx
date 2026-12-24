import type * as React from 'react'
import { getFormatter, getTranslations } from 'next-intl/server'
import type { Flag } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { labelWordsOf } from '@/modules/shell/labels'

/** The labels that warn, as the flag each stands for: a reader dismisses the notice of a flag once, on any page. */
const FLAG_OF: Partial<Record<Label, Flag>> = { mature: 'nsfw', tweaked: 'tweaked', jailbreak: 'jailbreak' }

/** What the page is about: a source, one source's copy of an app, or the copy AltShelf recommends. */
const SENTENCES = { source: 'summaryFlagged', copy: 'summaryCopy', recommended: 'summaryApp' } as const

interface LabelNoticeOptions {
  /** The labels the page shows. The ones that are only facts need no explaining. */
  labels: readonly Label[]
  about: keyof typeof SENTENCES
  /** Nobody has reviewed who publishes the source, which the same line says. */
  isUnreviewed?: boolean
}

/** The one line under a page's badges that explains them (§9), and nothing where none of them warns. */
export async function labelNotice(options: LabelNoticeOptions): Promise<React.ReactElement | undefined> {
  const warnings = options.labels.filter((label) => FLAG_OF[label] !== undefined)
  const isUnreviewed = options.isUnreviewed === true
  if (warnings.length === 0 && !isUnreviewed) {
    return undefined
  }

  const t = await getTranslations('notices')
  const words = labelWordsOf(await getTranslations('labels'))
  const labels = (await getFormatter()).list(warnings.map((label) => words[label]))

  return (
    <NoticeGate
      notices={[
        ...(isUnreviewed ? (['unverified'] as const) : []),
        ...warnings.flatMap((label) => FLAG_OF[label] ?? [])
      ]}
      dismissLabel={t('dismiss')}
    >
      {warnings.length === 0
        ? t('summaryUnverified')
        : t(isUnreviewed ? 'summaryBoth' : SENTENCES[options.about], { labels })}
    </NoticeGate>
  )
}
