import { TitleSkeleton } from '@/modules/storefront/skeletons'

/** The news page's shell before its title arrives: the title with the lede, then the grid of cards. */
export default function Loading() {
  return <TitleSkeleton lede grid='cards' />
}
