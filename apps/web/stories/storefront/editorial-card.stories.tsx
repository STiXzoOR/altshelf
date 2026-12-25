import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import { CLIP, DELTA, LABEL_WORDS, NEWS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { GetButton } from '@/components/storefront/get-flow'
import { tintStyle } from '@/lib/tint'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The one card with a picture and a headline: a hero, a Today card and what a source features. Toggle the scheme and
 * `html[data-nsfw]`: the card keeps its own colours in both, and a mature app's pictures are blurred.
 */
const meta: Meta<typeof EditorialCard> = {
  title: 'Storefront/Editorial card',
  component: EditorialCard,
  parameters: { layout: 'padded' },
  args: {
    variant: 'expanded',
    listing: DELTA,
    eyebrow: 'Games',
    href: '/apps/delta',
    action: <GetButton target={appTarget(DELTA)} label='Get' tone='clear' />,
    labelWords: LABEL_WORDS,
    revealLabel: 'Show this artwork'
  },
  decorators: [
    (Story) => (
      <div className='max-w-xl'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof EditorialCard>

const MATURE = { ...DELTA, app: { ...DELTA.app, labels: ['mature'] as const, sensitive: true } }

export const Expanded: Story = {}

/** No screenshots: the icon stands large on the publisher's colour. */
export const ExpandedOnATint: Story = { args: { listing: PROVENANCE, href: '/apps/provenance' } }

export const ExpandedMature: Story = { args: { listing: MATURE } }

export const Today: Story = { args: { variant: 'today' } }

/** No screenshots and no colour: the key colour is the ground. */
export const TodayOnATint: Story = {
  args: { variant: 'today', listing: CLIP, eyebrow: 'Utilities', href: '/apps/clip' }
}

export const TodayMature: Story = { args: { variant: 'today', listing: MATURE } }

/** A story brings its own picture, colour and words, and Get lies over the card's link. */
export const AStory: Story = {
  args: {
    variant: 'today',
    eyebrow: 'Happening now',
    title: NEWS[0]!.title,
    blurb: NEWS[0]!.caption,
    image: NEWS[0]!.imageUrl,
    tint: tintStyle(NEWS[0]!.tint)
  }
}

/** The wide card of a row: its picture beside its words, except on a phone. */
export const Stretched: Story = {
  args: { ...AStory.args, stretch: true },
  decorators: [(Story) => <Story />]
}

const PLAIN = { ...PROVENANCE, app: { ...PROVENANCE.app, labels: ['tweaked', 'beta'] as const } }

/** What feeds send for a headline: one line, more than the card has room for, and one word wider than a phone's card. */
const HEADLINES = [
  'Eight consoles',
  'Every console you grew up with, in one app that also remembers where you stopped playing',
  'Dateiverwaltungsprogramm für Erweiterungen, Verknüpfungen und selbst signierte Anwendungen',
  'Donaudampfschifffahrtsgesellschaftskapitänsmütze'
]

const between = (root: HTMLElement, slot: string): DOMRect =>
  root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!.getBoundingClientRect()

/** Nothing is cut at the foot, no word lies on the icon, and a headline too long for its box ends in an ellipsis. */
const everyWordHasRoom: NonNullable<Story['play']> = async (context) => {
  const cards = [...context.canvasElement.querySelectorAll<HTMLElement>('[data-slot="editorial-card"]')]
  await expect(cards).toHaveLength(HEADLINES.length * 2)

  for (const card of cards) {
    const title = card.querySelector<HTMLElement>('[data-slot="editorial-card-title"]')!
    const foot = card.getBoundingClientRect().bottom - between(card, 'lockup').bottom

    await expect(foot, title.textContent).toBeGreaterThanOrEqual(19.5)
    await expect(between(card, 'app-icon').bottom, title.textContent).toBeLessThanOrEqual(
      between(card, 'editorial-card-eyebrow').top + 1
    )
    await expect(title.scrollWidth, title.textContent).toBeLessThanOrEqual(title.clientWidth)
  }
}

/** A Today card with no screenshots, at the narrowest it is on each screen, with and without a line under the headline. */
export const TodayWithoutPictures: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <Story />],
  render: (args) => (
    <div className='grid w-100 gap-4 phone:w-72'>
      {HEADLINES.flatMap((title) =>
        [
          undefined,
          'A line under the headline that is long enough to need a second line of its own on every card.'
        ].map((blurb) => (
          <EditorialCard
            key={`${title}${blurb}`}
            {...args}
            variant='today'
            listing={PLAIN}
            title={title}
            blurb={blurb}
          />
        ))
      )}
    </div>
  ),
  play: everyWordHasRoom
}

export const TodayWithoutPicturesOnAPhone: Story = {
  ...TodayWithoutPictures,
  globals: { viewport: { value: 'phone' } }
}

/** The icon lies under the words' shade, and the control that lifts its blur still answers. */
export const TodayMatureWithoutPictures: Story = {
  args: {
    variant: 'today',
    listing: { ...PLAIN, app: { ...PLAIN.app, labels: ['mature'] as const, sensitive: true } }
  },
  play: async (context) => {
    const art = context.canvasElement.querySelector<HTMLElement>('[data-slot="editorial-card-icon"]')!
    document.documentElement.dataset['nsfw'] = 'blur'
    const reveal = within(art).getByRole('button', { name: 'Show this artwork' })
    const box = reveal.getBoundingClientRect()

    await expect(reveal).toContainElement(
      document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) as HTMLElement
    )
    await userEvent.click(reveal)
    await expect(within(art).queryByRole('button')).toBeNull()
    delete document.documentElement.dataset['nsfw']
  }
}
