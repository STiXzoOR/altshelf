import type { Metadata } from 'next'

/**
 * What a page tells a link preview.
 *
 * §7.7 wants a title, a description, a canonical and Open Graph on every page. Building them in one place is what
 * stops five pages each deciding for themselves whether the canonical carries the trailing slash.
 *
 * A page whose subject does not exist returns an empty object rather than a title: it is about to answer 404, and
 * a title would put the slug someone guessed into a preview card.
 */
interface PageMetadata {
  title: string
  description: string
  canonical: string
}

export function pageMetadata(page: PageMetadata): Metadata {
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.canonical },
    openGraph: {
      type: 'website',
      title: page.title,
      description: page.description,
      url: page.canonical
    }
  }
}
