/** The QR code of an app's or a source's page here, for the desktop's Get. */
import { apiError, apiRateLimited, withinRateLimit } from '@/lib/api/respond'
import { withCache } from '@/lib/cache-headers'
import { qrSvg } from '@/lib/qr'
import { siteUrl } from '@/lib/site'

/**
 * The pages it draws. It is open to everybody, and a code with our mark on it that led somewhere else would be a gift to
 * whoever wanted one.
 */
const PAGE = /^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?(?:apps|sources)\/[^?#\s\\]+$/

/** More than any page's address has. The largest code there is holds twice as much, and no camera reads that off a screen. */
const LONGEST = 500

function addressOf(path: string | null): string | null {
  if (path === null || path.length > LONGEST || !PAGE.test(path)) {
    return null
  }
  const address = siteUrl(path)

  // An address that a browser would read as another one: `/apps/../submit`.
  return new URL(address).href === address ? address : null
}

export async function GET(request: Request): Promise<Response> {
  if (!(await withinRateLimit(request))) {
    return apiRateLimited()
  }

  const address = addressOf(new URL(request.url).searchParams.get('path'))
  if (address === null) {
    return apiError('invalid_query', 'path has to be the path of an app or a source on AltShelf.', 400)
  }

  return withCache(
    new Response(qrSvg(address), {
      headers: { 'content-type': 'image/svg+xml', 'x-content-type-options': 'nosniff' }
    })
  )
}
