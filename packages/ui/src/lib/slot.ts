import { renderElement, type RenderProp } from '@ui-sdk/react/primitive'

/** What the element a component renders can be changed for, on a component with no primitive behind it. */
export type RenderableProps<Tag extends keyof React.JSX.IntrinsicElements> = React.ComponentProps<Tag> & {
  render?: RenderProp | undefined
}

/** The slot a component built on this one gives it, in place of the component's own. */
export interface SlotProps {
  'data-slot'?: string | undefined
}

/**
 * The `render` of a UI SDK part, under this package's slot name rather than the part's.
 *
 * A UI SDK part keeps its own `data-slot` over one it is passed, and gives way only to the element in `render`. The
 * vendored components name their parts as the shadcn registry does, and every selector here reads those names, so
 * the name goes on that element. It is an element wherever the caller gave no function, because `Button` renders on
 * the server and a function does not cross to the client.
 */
export function slotted<State>(tag: string, slot: string, render: RenderProp<State> | undefined): RenderProp<State> {
  if (typeof render === 'function') {
    return (props, state) => render({ ...props, 'data-slot': slot }, state)
  }

  return renderElement(tag, { 'data-slot': slot }, render)
}
