import { getConfig } from '@testing-library/react'
import { expect, it } from 'vitest'

it('waits long enough for a sheet, whose code is loaded when it is first opened', () => {
  expect(getConfig().asyncUtilTimeout).toBe(4000)
})
