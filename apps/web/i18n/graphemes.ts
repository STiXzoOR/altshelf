const segmenter = new Intl.Segmenter('en-GB', { granularity: 'grapheme' })

/** The characters of a text as a reader counts them: a letter with its marks is one, and so is a flag. */
export const graphemesOf = (text: string): string[] => [...segmenter.segment(text)].map((part) => part.segment)
