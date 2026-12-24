import { describe, expect, it } from 'vitest'
import { revisionOf } from '@/lib/revision'

describe('the revision of the pages the worker keeps', () => {
  it('is the commit Vercel names, where Vercel builds', () => {
    expect(revisionOf({ VERCEL_GIT_COMMIT_SHA: 'abc' }, () => 'def\n')).toBe('abc')
  })

  it('is the one that is checked out, where Actions builds and Vercel has named none', () => {
    expect(revisionOf({}, () => 'def\n')).toBe('def')
    expect(revisionOf({ VERCEL_GIT_COMMIT_SHA: '' }, () => 'def\n')).toBe('def')
  })

  it('is new for every build that has neither, so an old page is never taken for the current one', () => {
    const none = () => null

    expect(revisionOf({}, none)).toMatch(/^[\da-f-]{36}$/)
    expect(revisionOf({}, none)).not.toBe(revisionOf({}, () => ''))
  })
})
