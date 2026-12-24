/**
 * The colour at the page's very top, for the body to take (`page-edge` in the stylesheet).
 *
 * The body is above everything that knows the colour, so it goes up as a rule on the root. The rule is in the page
 * itself: it is there at the first paint, changes with what gave it, and goes with the page it belongs to. With Cache
 * Components on, Next would keep the last page hidden in the document, and its rule with it. The colours come from
 * `lib/page-top.ts`, which writes nothing but `oklch()`.
 */
interface PageTopProps {
  light: string
  dark: string
}

export function PageTop(props: PageTopProps) {
  return <style data-slot='page-top'>{`:root{--page-top:${props.light}}.dark{--page-top:${props.dark}}`}</style>
}
