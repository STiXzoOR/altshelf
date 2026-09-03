'use client'

/**
 * Hands a link to the platform's share sheet.
 *
 * The capability check is the load-bearing part. `navigator.share` exists on phones and in Safari and almost
 * nowhere else, so a caller renders the copy button instead when `supported` is false rather than offering a
 * control that opens nothing.
 *
 * A dismissed sheet rejects with `AbortError`. That is the reader saying no, not a failure, so it resolves `false`
 * like every other unshared outcome and nothing is reported.
 */
interface Share {
  share: (data: ShareData) => Promise<boolean>
  supported: boolean
}

export function useShare(): Share {
  const supported = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const share = async (data: ShareData) => {
    if (!supported) {
      return false
    }
    try {
      await navigator.share(data)
      return true
    } catch {
      return false
    }
  }

  return { share, supported }
}
