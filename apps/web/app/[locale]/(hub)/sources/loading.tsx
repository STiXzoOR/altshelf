import { TitleSkeleton } from '@/modules/storefront/skeletons'

/** The directory's shell before its title arrives: the title with the lede, the filter, then the chart cards. */
export default function Loading() {
  return <TitleSkeleton lede grid='charts' />
}
