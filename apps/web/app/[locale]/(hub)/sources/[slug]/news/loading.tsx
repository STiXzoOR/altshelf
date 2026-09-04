import { TitleSkeleton } from '@/modules/storefront/skeletons'

/** A source's news page's shell: the title with the lede, then the grid of cards. */
export default function Loading() {
  return <TitleSkeleton lede grid='cards' />
}
