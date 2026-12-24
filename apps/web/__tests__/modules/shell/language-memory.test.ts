import { afterEach, expect, it, vi } from 'vitest'
import { renewLanguage } from '@/modules/shell/language-memory'

const written = () => vi.spyOn(document, 'cookie', 'set')

afterEach(() => {
  vi.restoreAllMocks()
  document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
})

it('writes a chosen language again for its full year, because Safari ends a script’s cookie after a week', () => {
  document.cookie = 'NEXT_LOCALE=pt-BR; path=/'
  const writes = written()

  renewLanguage()

  expect(writes.mock.calls).toEqual([['NEXT_LOCALE=pt-BR; path=/; max-age=31536000; samesite=lax']])
})

it.each(['', 'other=1', 'NEXT_LOCALE=xx'])('chooses none for a reader who chose none: "%s"', (cookie) => {
  document.cookie = `${cookie}; path=/`
  const writes = written()

  renewLanguage()

  expect(writes).not.toHaveBeenCalled()
})
