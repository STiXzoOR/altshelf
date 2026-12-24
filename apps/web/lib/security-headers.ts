import type { NextConfig } from 'next'

type Header = Awaited<ReturnType<NonNullable<NextConfig['headers']>>>[number]

/**
 * What every answer tells the browser: no other site may show ours in a frame, where a click could be led onto the submit
 * form; a file is what its type says; and another site learns which site a reader came from and not which page.
 *
 * None of it touches the installed app, which is a window and no frame, a share image, which is a PNG by its type, or what
 * another site reads from the API, which `Access-Control-Allow-Origin` allows. A policy for scripts is not here: the pages
 * have scripts inline and are kept at the edge, so a nonce would be the same for everybody (ADR 0048).
 */
export const SECURITY_HEADERS: Header = {
  source: '/:path*',
  headers: [
    { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
  ]
}
