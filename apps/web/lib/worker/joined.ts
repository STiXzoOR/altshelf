interface Limit<Answer> {
  /** After this long the work is given up, whether or not it ever ends. */
  milliseconds: number
  /** What those who waited for it are told then. */
  late: Answer
}

type Once<Answer> = (key: string, work: () => Promise<Answer>) => Promise<Answer>

/** Has work under one name done once at a time: whoever asks while it is done gets the same answer. */
export function joined<Answer>(limit: Limit<Answer>): Once<Answer> {
  const underWay = new Map<string, Promise<Answer>>()

  async function begin(key: string, work: () => Promise<Answer>): Promise<Answer> {
    let timer: ReturnType<typeof setTimeout> | undefined
    const isLate = new Promise<Answer>((resolve) => {
      timer = setTimeout(() => resolve(limit.late), limit.milliseconds)
    })
    try {
      return await Promise.race([work(), isLate])
    } finally {
      clearTimeout(timer)
      underWay.delete(key)
    }
  }

  return (key, work) => {
    const answer = underWay.get(key) ?? begin(key, work)
    underWay.set(key, answer)

    return answer
  }
}
