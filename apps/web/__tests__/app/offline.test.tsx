import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import Offline, { generateMetadata } from '@/app/[locale]/[store]/(hub)/offline/page'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

const props = { params: Promise.resolve({ locale: 'en-GB', store: 'all' }), searchParams: Promise.resolve({}) }

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('/offline', () => {
  it('says what is wrong once, what is still there, and leads to Today', async () => {
    render(await Offline(props))
    const main = within(screen.getByRole('main'))

    expect(main.getByRole('heading', { level: 1, name: 'You’re offline' })).toBeInTheDocument()
    expect(main.getByText('The pages you’ve opened are still here.')).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Go to Today' })).toHaveAttribute('href', '/')
    expect(main.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(main.queryByRole('status')).toBeNull()
  })

  it('is not for a search engine', async () => {
    expect(await generateMetadata(props)).toMatchObject({ robots: { index: false } })
  })

  it('has no axe violations', async () => {
    const view = render(await Offline(props))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
