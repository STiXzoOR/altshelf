'use client'

import * as React from 'react'
import { AmbientBackground } from '@/components/storefront/ambient-background'
import { Shelf } from '@/components/storefront/shelf'

/**
 * The hero carousel's island: the one-column strip and the ambient background, joined by which card the strip is
 * on. The cards arrive as children already rendered on the server, so the listings never reach the client; the
 * strip reports its page and the background follows.
 */
interface HeroStripProps {
  /** One picture per card for the ambient background, in the strip's order. */
  artworks: readonly (string | undefined)[]
  /** What the strip is called, for a reader: "Featured". */
  label: string
  children: React.ReactNode
}

export function HeroStrip(props: HeroStripProps) {
  const [current, setCurrent] = React.useState(0)

  return (
    <>
      <AmbientBackground artworks={props.artworks} current={current} />
      <Shelf
        label={props.label}
        columns='shelf-cols-1'
        gap='shelf-gap-2.5 lg:shelf-gap-5'
        inset='hero'
        dots
        onPageChange={setCurrent}
      >
        {props.children}
      </Shelf>
    </>
  )
}
