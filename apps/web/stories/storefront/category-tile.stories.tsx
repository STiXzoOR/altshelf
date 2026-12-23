import { GameController01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, DOLPHIN, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { CategoryTile } from '@/components/storefront/category-tile'
import { CATEGORY_ITEMS, CATEGORY_LABELS } from '@/modules/hub/categories'

/** A category painted from the colours of the apps in it, with two of them in its corner. */
const meta: Meta<typeof CategoryTile> = {
  title: 'Storefront/Category tile',
  component: CategoryTile,
  args: {
    label: 'Games',
    href: '/categories/games',
    icon: GameController01Icon,
    apps: [DELTA.app, DOLPHIN.app, PROVENANCE.app],
    tint: 'oklch(0.66 0.17 145)'
  }
}

export default meta
type Story = StoryObj<typeof CategoryTile>

export const Default: Story = {}

/** Every category in its own colour, as each is until its apps publish one. */
export const Grid: Story = {
  render: () => (
    <div className='grid grid-cols-2 gap-3 tablet:grid-cols-4 tablet:gap-4 desktop:grid-cols-4 desktop:gap-4'>
      {CATEGORY_ITEMS.map((category) => (
        <CategoryTile
          key={category.id}
          label={CATEGORY_LABELS[category.id]}
          href={`/categories/${category.id}`}
          icon={category.icon}
          tint={category.tint}
        />
      ))}
    </div>
  )
}
