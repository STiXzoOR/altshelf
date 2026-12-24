/**
 * A publisher's words where they stand alone: a tab, a search result, a chat. On a page they stay as they were written.
 */
import { truncate } from '@/modules/hub/og-words'

/** The marks that turn the words after them around. In a title they would turn AltShelf's own name around as well. */
const DIRECTION_MARKS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu

/** What a search result has room for, twice over. A feed's description can be a book. */
const DESCRIPTION_LIMIT = 300

/** More of a text than the limit can need, so that a book is not read to its end. */
const READ_LIMIT = 4000

export const titleText = (text: string): string => text.replaceAll(DIRECTION_MARKS, '').replaceAll(/\s+/g, ' ').trim()

export const descriptionText = (text: string): string =>
  truncate(titleText(text.slice(0, READ_LIMIT)), DESCRIPTION_LIMIT)
