import type { Metadata } from 'next'

/**
 * No picture, unless a page names its own. A page that is not there names nothing, and Next would then write where the
 * nearest image's file is in the tree, with the hidden store in it (ADR 0048).
 */
export const metadata: Metadata = { openGraph: { images: [] } }

export default function StoreLayout(props: LayoutProps<'/[locale]/[store]'>) {
  return props.children
}
