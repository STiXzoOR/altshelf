/** The bundle ids whose override was added, changed or removed, in order: what a caller has to recompute. */
export function changedOverrides<T>(before: ReadonlyMap<string, T>, after: ReadonlyMap<string, T>): string[] {
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((bundleId) => before.get(bundleId) !== after.get(bundleId))
    .toSorted()
}
