import { GameController01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, DOLPHIN, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import type { Category } from '@altshelf/core/categories'
import { CategoryTile } from '@/components/storefront/category-tile'
import { categoryIcon, categoryTint } from '@/modules/hub/categories'

/** A category painted from the colours of the apps in it, with two of them in its corner. */
const meta: Meta<typeof CategoryTile> = {
  title: 'Storefront/Category tile',
  component: CategoryTile,
  args: {
    label: 'Games',
    href: '/games',
    icon: GameController01Icon,
    apps: [DELTA.app, DOLPHIN.app, PROVENANCE.app],
    tint: 'oklch(0.66 0.17 145)'
  }
}

export default meta
type Story = StoryObj<typeof CategoryTile>

export const Default: Story = {}

const CATEGORIES: readonly { id: Category; label: string }[] = [
  { id: 'developer', label: 'Developer Tools' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'games', label: 'Games' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'photo-video', label: 'Photo & Video' },
  { id: 'social', label: 'Social' },
  { id: 'utilities', label: 'Utilities' },
  { id: 'other', label: 'Other' }
]

/** Every category in its own colour, as each is until its apps publish one. */
export const Grid: Story = {
  render: () => (
    <div className='grid grid-cols-2 gap-3 tablet:grid-cols-4 tablet:gap-4 desktop:grid-cols-4 desktop:gap-4'>
      {CATEGORIES.map((category) => (
        <CategoryTile
          key={category.id}
          label={category.label}
          href={`/categories/${category.id}`}
          icon={categoryIcon(category.id)}
          tint={categoryTint(category.id)}
        />
      ))}
    </div>
  )
}
