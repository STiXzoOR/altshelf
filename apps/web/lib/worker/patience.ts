interface Patience {
  milliseconds: number
  /** Whether the page can be shown without the answer. */
  isKept: () => Promise<boolean>
}

/**
 * Whether to stop waiting for an answer: it is late, and the page is kept.
 *
 * An answer in time stops the clock, so nothing is looked up for a request that is over. One that fails throws.
 */
export async function isAnsweredLate(answer: Promise<unknown>, patience: Patience): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const isGivenUp = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => {
      resolve(patience.isKept())
    }, patience.milliseconds)
  })

  try {
    // Late and not kept is worth any wait, so that alone does not end the race.
    return (await Promise.race([answer.then(() => false), isGivenUp])) || (await answer.then(() => false))
  } finally {
    clearTimeout(timer)
  }
}
