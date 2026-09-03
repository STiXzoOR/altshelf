interface Bag {
  url: string
}
export function read({ url }: Bag): string {
  return url
}
