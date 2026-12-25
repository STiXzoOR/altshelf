import { describe, expect, it } from 'vitest'
import { publishedAsset } from '../src/published-asset.ts'

describe('publishedAsset', () => {
  const asset = { name: 'catalogue.db', state: 'uploaded', url: 'https://api.github.com/assets/1' }

  it('finds the asset by its name', () => {
    expect(publishedAsset([{ ...asset, name: 'catalogue-previous.db' }, asset], 'catalogue.db')).toBe(asset)
  })

  it('takes no asset whose upload broke, which GitHub keeps as an empty one', () => {
    expect(publishedAsset([{ ...asset, state: 'starter' }], 'catalogue.db')).toBeUndefined()
  })
})
