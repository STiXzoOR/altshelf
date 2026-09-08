import { GameController01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CategoryTile } from '@/components/storefront/category-tile'
import { CATEGORY_ITEMS, CATEGORY_LABELS } from '@/modules/hub/categories'

/** The App Store's category tile: the category's colour, its glyph in the corner, its name at the foot. */
const meta: Meta<typeof CategoryTile> = {
  title: 'Storefront/Category tile',
  component: CategoryTile,
  args: { label: 'Games', href: '/apps?category=games', icon: GameController01Icon, tint: 'oklch(0.66 0.17 145)' }
}

export default meta
type Story = StoryObj<typeof CategoryTile>

export const Default: Story = {}

/** Every category, five across from `xl` as the App Store's Categories page lays them out. */
export const Grid: Story = {
  render: () => (
    <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5'>
      {CATEGORY_ITEMS.map((category) => (
        <CategoryTile
          key={category.id}
          label={CATEGORY_LABELS[category.id]}
          href={`/apps?category=${category.id}`}
          icon={category.icon}
          tint={category.tint}
        />
      ))}
    </div>
  )
}
