/** How the framework names a tab after its page. */
export const TAB_TITLE = '%s · AltShelf'

/** The same for a page that changes its own title without asking the server. */
export const inTab = (title: string): string => TAB_TITLE.replace('%s', () => title)
