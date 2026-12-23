import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StoreIcon } from '@/components/storefront/store-icon'
import { storeOptions } from '@/modules/shell/store-options'

const OPTIONS = storeOptions({
  all: 'Every store',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore',
  feather: 'Feather',
  livecontainer: 'LiveContainer'
})

/** Each store as an app's icon, at the pill's 24px and the picker's 36. */
const meta: Meta<typeof StoreIcon> = {
  title: 'Storefront/Store icon',
  component: StoreIcon,
  parameters: { layout: 'centered' },
  render: () => (
    <div className='flex flex-col gap-4'>
      {([24, 36] as const).map((size) => (
        <div key={size} className='flex gap-3'>
          {OPTIONS.map((option) => (
            <StoreIcon key={option.value} option={option} size={size} />
          ))}
        </div>
      ))}
    </div>
  )
}

export default meta

export const EveryStore: StoryObj<typeof StoreIcon> = {}
