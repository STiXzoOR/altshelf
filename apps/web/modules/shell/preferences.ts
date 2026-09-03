/**
 * The reader's choices, as vocabulary rather than as hooks.
 *
 * Free of `'use client'` on purpose: the boot script is rendered by a server component and needs these lists, and
 * every export of a client module becomes a reference the server cannot read. Keeping the words here is what lets
 * the script and the controls that write these values share one definition of what a valid value is.
 *
 * **The first entry of each list is the default.** The script relies on it, which is what keeps it short enough to
 * read in one go.
 */
import type { StoreId } from '@altshelf/constants/catalog'
import { STORE_IDS } from '@altshelf/constants/stores'

/** Which store's apps to show. `all` leads, because a hub that hides most of itself looks empty. */
export type StoreFilter = 'all' | StoreId

export const STORE_FILTERS: readonly StoreFilter[] = ['all', ...STORE_IDS]

/** What to do with artwork from a source a reviewer flagged. */
export type SensitiveMode = 'blur' | 'show'

/** `blur` leads: the reader who has expressed no preference is the one who must not be shown it. */
export const SENSITIVE_MODES: readonly SensitiveMode[] = ['blur', 'show']
