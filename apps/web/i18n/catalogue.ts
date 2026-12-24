/** The words of one language, by namespace and key. */
export type Catalogue = Record<string, Record<string, string>>

/** Every namespace of the default catalogue, overlaid with whatever the translation actually has. */
export function mergeCatalogues(fallback: Catalogue, translated: Catalogue): Catalogue {
  return Object.fromEntries(
    Object.entries(fallback).map((entry) => [entry[0], { ...entry[1], ...translated[entry[0]] }])
  )
}
