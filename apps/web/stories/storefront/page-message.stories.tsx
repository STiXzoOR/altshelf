import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { IntentLink } from '@/components/storefront/intent-link'
import { PageMessage } from '@/components/storefront/page-message'

const meta: Meta<typeof PageMessage> = {
  title: 'Storefront/Page message',
  component: PageMessage,
  parameters: { layout: 'fullscreen' }
}

export default meta
type Story = StoryObj<typeof PageMessage>

/** An address nobody has. */
export const NotFound: Story = {
  args: {
    title: 'This page isn’t on the shelf',
    body: 'It may have moved, or the source that listed it took it down.',
    children: (
      <IntentLink href='/' className={buttonVariants()}>
        Go to Today
      </IntentLink>
    )
  }
}

/** A page that could not be read. */
export const Failed: Story = {
  args: { title: 'This page is not available', children: <Button variant='secondary'>Try again</Button> }
}
