import { describe, expect, it, vi } from 'vitest'
import Submit from '@/app/[locale]/[store]/(hub)/submit/page'
import { redirect } from '@/i18n/navigation'

// The server action reaches GitHub; the page only ever handed it to the island, and now hands nothing.
vi.mock('@/actions/submit-source', () => ({ submitSource: vi.fn<() => Promise<never>>() }))

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  redirect: vi.fn()
}))

describe('/submit', () => {
  it('sends the reader to the directory with the dialog open, in their own locale (2026-09-07)', async () => {
    // Submitting a source is a dialog on the directory now (spec §20.8); the old address still works because a link
    // to it may be anywhere, and it lands where the form is.
    await Submit({ params: Promise.resolve({ locale: 'de', store: 'all' }), searchParams: Promise.resolve({}) })

    expect(redirect).toHaveBeenCalledWith({ href: '/sources?submit=true', locale: 'de' })
  })
})
