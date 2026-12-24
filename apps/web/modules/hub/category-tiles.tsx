import { getTranslations } from 'next-intl/server'
import type { AppView } from '@altshelf/constants/catalog'
import type { Category } from '@altshelf/core/categories'
import { CategoryTile } from '@/components/storefront/category-tile'
import type { Shelf } from '@/data/hub-types'
import { categoryHref, categoryIcon, categoryKey, categoryTint } from '@/modules/hub/categories'

interface CategoryTilesProps {
  categories: readonly Category[]
  /** The catalogue's shelves, for the apps whose colours and icons a tile shows. */
  shelves: readonly Shelf[]
}

/** The categories as coloured tiles: two across on a phone and four from there. */
export async function CategoryTiles(props: CategoryTilesProps) {
  const words = await getTranslations('app')
  const appsIn = (category: string): readonly AppView[] =>
    props.shelves
      .flatMap((shelf) => (shelf.kind === 'category' && shelf.category === category ? shelf.listings : []))
      .map((listing) => listing.app)

  return (
    <div data-slot='category-tiles' className='grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'>
      {props.categories.map((category) => (
        <CategoryTile
          key={category}
          label={words(categoryKey(category))}
          href={categoryHref(category)}
          icon={categoryIcon(category)}
          apps={appsIn(category)}
          tint={categoryTint(category)}
        />
      ))}
    </div>
  )
}
