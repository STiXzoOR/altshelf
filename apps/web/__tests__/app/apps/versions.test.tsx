import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VersionsPage from '@/app/[locale]/(hub)/apps/[bundleId]/versions/page'
import { resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const BUNDLE_ID = 'com.rileytestut.Delta'

const paramsFor = (bundleId: string) => ({
  params: Promise.resolve({ locale: 'en-GB', bundleId: encodeURIComponent(bundleId) }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('the canonical version history', () => {
  it('lists every version the canonical source offers, newest first', async () => {
    render(await VersionsPage(paramsFor(BUNDLE_ID)))

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      '1.7.1',
      '1.7.0'
    ])
  })

  it('words each release date and each size', async () => {
    render(await VersionsPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByText('1 September 2026')).toBeInTheDocument()
    expect(screen.getByText('42 MB')).toBeInTheDocument()
  })

  it('names the app it is the history of', async () => {
    render(await VersionsPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByRole('heading', { level: 1, name: 'Version history' })).toBeInTheDocument()
    expect(screen.getByText('Delta')).toBeInTheDocument()
  })

  it('shows the empty state when a carrier lists only the current release', async () => {
    stubHub({ versions: async () => [] })
    render(await VersionsPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByText('No version history')).toBeInTheDocument()
  })

  it('404s on an unknown bundle id', async () => {
    await expect(VersionsPage(paramsFor('com.example.nothing'))).rejects.toThrow()
  })
})
