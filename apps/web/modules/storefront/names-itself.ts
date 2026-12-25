/** Letters alone: a Greek word loses its accent in capitals, and a name can be written without one. */
const lettersOf = (text: string): string => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

/**
 * Whether a source's name says already that it is one. Half of all sources call themselves so, and "the Quantum Source
 * source" says it twice.
 *
 * `words` is what the reader's language calls a source, parted by commas (`get.sourceWords`). The English words are in
 * every language's, because most sources have an English name.
 */
export function namesItself(name: string, words: string): boolean {
  const letters = lettersOf(name)

  return words.split(',').some((word) => letters.includes(lettersOf(word.trim())))
}
