/** What a release says of one of its files. */
export interface ReleaseAsset {
  name: string
  state: string
  url: string
}

/**
 * The published file of this name, or `undefined`.
 *
 * An upload that broke can leave an empty asset with the right name, in the state `starter`. That is not a published file.
 */
export function publishedAsset(assets: ReleaseAsset[], name: string): ReleaseAsset | undefined {
  return assets.find((asset) => asset.name === name && asset.state === 'uploaded')
}
