/** Where the results of a search are, whoever asks: a field, a recent search or a suggested one. */
export const resultHref = (query: string): string => `/apps?${new URLSearchParams({ q: query }).toString()}`
