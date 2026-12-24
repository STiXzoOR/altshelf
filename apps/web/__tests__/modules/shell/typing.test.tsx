import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useTyping, whenNotTyping } from '@/modules/shell/typing'

function Form() {
  useTyping(true)
  return null
}

it('does everything that waited for a form once it has gone, in turn and once', () => {
  const done: string[] = []
  const form = render(<Form />)
  whenNotTyping(() => done.push('reload'))
  whenNotTyping(() => done.push('refresh'))
  expect(done).toEqual([])

  form.unmount()
  expect(done).toEqual(['reload', 'refresh'])

  render(<Form />).unmount()
  expect(done).toHaveLength(2)
})

it('does it at once where nobody is filling anything in', () => {
  const work = vi.fn<() => void>()
  whenNotTyping(work)

  expect(work).toHaveBeenCalledOnce()
})
