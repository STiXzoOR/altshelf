import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, LABEL_WORDS, MANY } from '@altshelf/constants/test-support/catalog'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The App Store's "Top Free" shelf (§19.6): columns of three small lockups that snap per column. Fifteen rows are
 * five columns; a phone shows one and the edge of the next, a desktop three.
 */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** A shelf that is on the screen, which is drawn whole (`lockup-strip.test.tsx` has the one that is not). */
class SeenAtOnce {
  readonly #tell: (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void
  constructor(tell: (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void) {
    this.#tell = tell
  }
  observe(): void {
    this.#tell([{ isIntersecting: true }])
  }
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  vi.stubGlobal('IntersectionObserver', SeenAtOnce)
})
afterEach(() => vi.unstubAllGlobals())

function columnsIn(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll('[data-slot="lockup-column"]')] as HTMLElement[]
}

const SHELF_WORDS = { previous: 'Scroll back', next: 'Scroll forward' }

describe('lockup-columns', () => {
  it('lays fifteen listings out as five columns of three, inside a shelf named for the reader', () => {
    const view = render(
      <LockupColumns
        listings={MANY}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )

    expect(screen.getByRole('group', { name: 'New and updated' })).toBeInTheDocument()
    const columns = columnsIn(view.container)
    expect(columns).toHaveLength(5)
    for (const column of columns) {
      expect(column.querySelectorAll('[data-slot="lockup"]')).toHaveLength(3)
    }
  })

  it('lays one column and the edge of the next on a phone, two on an iPad and three on a desktop, each with the edge of the next, as approved', () => {
    const view = render(
      <LockupColumns
        listings={MANY}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )

    expect(view.container.querySelector('[data-slot="shelf-list"]')).toHaveClass(
      '[grid-auto-columns:min(86vw,340px)]',
      'shelf-gap-5',
      'tablet:shelf-cols-2',
      'desktop:[grid-auto-columns:minmax(300px,calc((100%-56px)/3))]',
      'desktop:shelf-gap-7'
    )
    expect(view.container.querySelector('[data-slot="shelf-list"]')).not.toHaveClass(
      'shelf-cols-11/10',
      'sm:shelf-cols-2'
    )
    expect(columnsIn(view.container)[0]).not.toHaveClass('w-11/12')
  })

  it('gives every row a Get of its own, for the source the shelf is of', () => {
    const view = render(
      <LockupColumns
        listings={[DELTA]}
        label='Apps'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )

    expect(screen.getByRole('button', { name: 'Get Delta' })).toHaveTextContent('Get')
    expect(view.container.querySelector('a button')).toBeNull()
  })

  it('parts the rows of a column with a hairline, and draws none under the last', () => {
    const view = render(
      <LockupColumns
        listings={MANY}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )
    const column = columnsIn(view.container)[0]
    const rows = [...(column?.querySelectorAll('[data-slot="lockup"]') ?? [])]

    expect(column).not.toHaveClass('gap-y-2')
    expect(rows.map((row) => row.classList.contains('before:bg-border'))).toEqual([true, true, false])
  })

  it('numbers the rows across the columns when the shelf is ranked', () => {
    const view = render(
      <LockupColumns
        listings={MANY}
        label='Carried by the most sources'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
        ranked
      />
    )
    const ranks = [...view.container.querySelectorAll('[data-slot="lockup-rank"]')].map((rank) => rank.textContent)

    expect(ranks).toEqual(Array.from({ length: 15 }, (_, index) => String(index + 1)))
  })

  it('numbers nothing when it is not', () => {
    const view = render(
      <LockupColumns
        listings={MANY}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )

    expect(view.container.querySelector('[data-slot="lockup-rank"]')).toBeNull()
  })

  it('still renders a last column with fewer than three rows', () => {
    const view = render(
      <LockupColumns
        listings={MANY.slice(0, 4)}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )
    const columns = columnsIn(view.container)

    expect(columns).toHaveLength(2)
    expect(columns[1]?.querySelectorAll('[data-slot="lockup"]')).toHaveLength(1)
  })

  it('links every row where the caller says', () => {
    render(
      <LockupColumns
        listings={MANY.slice(0, 3)}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
      />
    )

    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', hrefFor(MANY[0]?.app.bundleId ?? ''))
  })

  it('has no axe violations', async () => {
    const view = render(
      <LockupColumns
        listings={MANY}
        label='New and updated'
        getLabel='Get'
        labelWords={LABEL_WORDS}
        shelfWords={SHELF_WORDS}
        hrefFor={hrefFor}
        ranked
      />
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
