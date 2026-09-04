import { within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import Submit from '@/app/[locale]/(hub)/submit/page'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

// The server action reaches GitHub; the page only hands it to the island.
vi.mock('@/actions/submit-source', () => ({ submitSource: vi.fn<() => Promise<never>>() }))

const params = { params: Promise.resolve({ locale: 'en-GB' }), searchParams: Promise.resolve({}) }

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe('/submit under the App Store layout', () => {
  it('opens with the page title and the lede', async () => {
    const view = render(await Submit(params))
    const title = view.container.querySelector<HTMLElement>('[data-slot="page-title"]')

    expect(title).not.toBeNull()
    expect(within(title as HTMLElement).getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(title?.querySelector('[data-slot="page-title-lede"]')?.textContent).toBeTruthy()
  })

  it('has no axe violations', async () => {
    const view = render(await Submit(params))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
