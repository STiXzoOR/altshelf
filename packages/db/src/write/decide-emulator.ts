/**
 * Whether a game is an emulator, which is what Games' Emulators shelf shows (redesign spec, amended 2026-12-23).
 *
 * Not a category: an emulator is a game to a reader, and the eight categories are the contract. A reviewer's word
 * comes first; after that the listing has to say so where a listing says what it is, which is its name, its subtitle
 * and the first sentence of its description. Further down, a game mentions emulators for all sorts of reasons.
 */
import type { Category } from '@altshelf/core/categories'

export interface EmulatorInput {
  override?: boolean | undefined
  /** The decided category, not the declared one. */
  category: Category
  name: string
  subtitle?: string | undefined
  description?: string | undefined
}

/** "Emulation" is left out on purpose: a native port says it runs without it. */
const EMULATOR = /emulators?\b|\bemu\b|\bretroarch\b/i

const sentences = new Intl.Segmenter('en', { granularity: 'sentence' })

const firstSentence = (text: string): string => sentences.segment(text.trim()).containing(0)?.segment ?? ''

export function decideEmulator(input: EmulatorInput): boolean {
  if (input.override !== undefined) {
    return input.override
  }

  return (
    input.category === 'games' &&
    [input.name, input.subtitle ?? '', firstSentence(input.description ?? '')].some((words) => EMULATOR.test(words))
  )
}
