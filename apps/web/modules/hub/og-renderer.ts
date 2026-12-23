import { Renderer } from '@takumi-rs/core'

/** The one renderer of the share cards. Module-level, because constructing it costs a native handle. */
export const renderer = new Renderer({})
