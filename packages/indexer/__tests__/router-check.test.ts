import { describe, expect, it } from 'vitest'
import { type RouterAnswer, type RouterRequest, unanswered } from '../src/router-check.ts'

const UPDATE: RouterAnswer = { status: 200, type: 'text/x-component' }

const nameOf = (request: RouterRequest): string => `${request.path}${request.isPrefetch ? ' ahead' : ''}`

const siteWith =
  (wrong: Record<string, RouterAnswer>) =>
  async (request: RouterRequest): Promise<RouterAnswer> => {
    await Promise.resolve()
    return wrong[nameOf(request)] ?? UPDATE
  }

describe('what a deployment answers the router', () => {
  it('is right when each page answers with an update, asked for by a tap and ahead of one', async () => {
    const asked: string[] = []
    const wrong = await unanswered(async (request) => {
      asked.push(`${request.path}${request.isPrefetch ? ' ahead' : ''}`)
      return UPDATE
    })

    expect(wrong).toEqual([])
    expect(asked).toEqual(expect.arrayContaining(['/', '/ ahead', '/de', '/de ahead', '/apps', '/apps ahead']))
  })

  it('names the page that sends a document, which the browser then loads anew', async () => {
    const wrong = await unanswered(siteWith({ '/': { status: 200, type: 'text/html; charset=utf-8' } }))

    expect(wrong).toEqual(['/ answered 200 text/html; charset=utf-8'])
  })

  it('names the page that is not found', async () => {
    const wrong = await unanswered(siteWith({ '/de ahead': { status: 404, type: 'text/x-component' } }))

    expect(wrong).toEqual(['/de, asked for ahead, answered 404 text/x-component'])
  })
})
