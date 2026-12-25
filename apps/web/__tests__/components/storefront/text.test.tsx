import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Text } from '@/components/storefront/text'
import { render } from '../../helpers/render'

/**
 * Publisher prose: an app description, a version's notes. It is the one component that renders text we did not
 * write, which is why the second assertion here is the important one.
 */

/**
 * jsdom lays nothing out, so every box is zero and no prose ever overflows. The geometry is stubbed on the
 * prototype before render, because the component measures on mount — which is the moment that decides whether a
 * "more" control is offered at all.
 */
function stubOverflow(scrollHeight: number, clientHeight: number): void {
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { value: scrollHeight, configurable: true })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { value: clientHeight, configurable: true })
}

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight')
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight')
})

describe('text', () => {
  it('renders the words it was given', () => {
    render(<Text>Two screens, one app.</Text>)

    expect(screen.getByText('Two screens, one app.')).toBeInTheDocument()
  })

  it('never renders publisher markup as markup', () => {
    // A description is a third party's string. Rendering it as HTML would make every feed an injection vector,
    // which is why there is no `dangerouslySetInnerHTML` anywhere in this component.
    const view = render(<Text>{'Now with <img src=x onerror=alert(1)> support'}</Text>)

    expect(view.container.querySelector('img')).toBeNull()
    expect(view.container.textContent).toContain('<img src=x onerror=alert(1)>')
  })

  it('turns a bare URL into a link that opens safely', () => {
    render(<Text>Read more at https://example.invalid/notes today</Text>)

    const link = screen.getByRole('link', { name: 'https://example.invalid/notes' })

    expect(link).toHaveAttribute('href', 'https://example.invalid/notes')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('says of prose whose language the feed did not say that nobody knows it, or it would be read as the page’s', async () => {
    const view = render(<Text>Two screens, one app.</Text>)

    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveAttribute('lang', '')
    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })

  it('says which language publisher prose is in, when the feed said', () => {
    // A reader's synthesiser switches voice rather than reading German aloud in an English one.
    const view = render(<Text lang='de'>Mit Unterstützung für zwei Bildschirme.</Text>)

    // On the prose itself, not on the wrapper: the wrapper also holds the "more" control, which is our words in
    // the reader's language rather than the publisher's.
    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveAttribute('lang', 'de')
    expect(view.container.querySelector('[data-slot="text"]')).not.toHaveAttribute('lang')
  })

  it('offers no more control when the prose fits', () => {
    render(<Text clamp={3}>Short.</Text>)

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('offers one when it does not, and expands on it', async () => {
    stubOverflow(160, 100)

    const view = render(
      <Text clamp={3} moreLabel='more'>
        A long description that runs past three lines.
      </Text>
    )

    const more = await screen.findByRole('button', { name: 'more' })
    await userEvent.click(more)

    expect(screen.queryByRole('button', { name: 'more' })).toBeNull()
    expect(view.container.querySelector('[data-slot="text"]')).toHaveAttribute('data-expanded', 'true')
    // Where the words were, and not at the top of the page.
    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveFocus()
  })

  it('says to a reader who hears it what there is more of', async () => {
    stubOverflow(160, 100)
    render(
      <Text clamp={3} moreLabel='More' moreOf='Version 1.7.1'>
        Notes that run past three lines.
      </Text>
    )

    expect(await screen.findByRole('button', { name: 'More Version 1.7.1' })).toBeInTheDocument()
    expect(screen.getByText('Version 1.7.1')).toHaveClass('sr-only')
  })

  it('lets each paragraph run in the direction of its own script', () => {
    const view = render(<Text>{'یاریەکی خۆش.\n\nA good game.'}</Text>)

    for (const paragraph of view.container.querySelectorAll('[data-slot="text-paragraph"]')) {
      expect(paragraph).toHaveAttribute('dir', 'auto')
    }
  })

  it('says more under the words, on no ground of its own, so it reads on a card and on glass', async () => {
    stubOverflow(160, 100)
    render(
      <Text clamp={5} moreLabel='More'>
        A long description that runs past five lines.
      </Text>
    )
    const more = await screen.findByRole('button', { name: 'More' })

    expect(more).not.toHaveClass('absolute')
    expect(more).not.toHaveClass('bg-background')
  })

  it('counts no empty line towards the fold, so it ends in words and never in an ellipsis alone', () => {
    const view = render(<Text clamp={5}>{'One.\r\n\r\nFEATURES\n \n\n• A list\n• of two'}</Text>)
    const paragraphs = [...view.container.querySelectorAll('[data-slot="text-paragraph"]')]

    expect(paragraphs.map((paragraph) => paragraph.textContent)).toEqual(['One.', 'FEATURES', '• A list\n• of two'])
    // The room between two is a margin, which no line clamp counts.
    expect(paragraphs[1]).toHaveClass('block', 'mt-[1lh]')
    expect(paragraphs[0]).not.toHaveClass('mt-[1lh]')
  })

  it('has no axe violations', async () => {
    const view = render(<Text>Two screens, one app.</Text>)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  it("sets publisher copy at the App Store's body: 13 on 18 from sm, iOS's 17 below", () => {
    const view = render(<Text moreLabel='more'>Classic games, one app.</Text>)

    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveClass('text-body', 'leading-snug')
  })
})
