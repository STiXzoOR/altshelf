import type { Trust } from '@altshelf/constants/catalog'
import type { HealthLabels } from '@/components/storefront/health-dot'
import type { TrustLabels } from '@/components/storefront/trust-badge'

/** The `source` namespace's word for each trust level. */
export const TRUST_KEYS = {
  official: 'trustOfficial',
  developer: 'trustDeveloper',
  community: 'trustCommunity',
  unverified: 'trustUnverified'
} as const satisfies Readonly<Record<Trust, string>>

type Translate = (key: string) => string

/** Each trust level in the reader's words. `words` is the `source` namespace's translator. */
export const trustLabelsOf = (words: Translate): TrustLabels => ({
  official: words(TRUST_KEYS.official),
  developer: words(TRUST_KEYS.developer),
  community: words(TRUST_KEYS.community),
  unverified: words(TRUST_KEYS.unverified)
})

/** What the last run found of a source, in the same namespace's words. */
export const healthLabelsOf = (words: Translate): HealthLabels => ({
  healthy: words('healthHealthy'),
  degraded: words('healthDegraded'),
  unreachable: words('healthUnreachable')
})
