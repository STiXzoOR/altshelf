/**
 * What a reader chose, in the browser's storage. A cookie is what the site reads, and Safari ends one that a script wrote
 * after seven days; this stays, and a visit without the cookie writes it back. A browser that refuses the storage throws at
 * every touch of it, and the site then has the cookie alone.
 */
export function readRecord(name: string): string | null {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}

export function writeRecord(name: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(name)
    } else {
      localStorage.setItem(name, value)
    }
  } catch {
    // Refused, or full. Nothing depends on it.
  }
}
