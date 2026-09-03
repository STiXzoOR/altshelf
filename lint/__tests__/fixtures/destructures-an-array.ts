export function first(list: readonly string[]): string | undefined {
  const [head] = list
  return head
}
