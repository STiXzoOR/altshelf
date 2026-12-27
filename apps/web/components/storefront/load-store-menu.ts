/** The menu itself, which only a desktop and an iPad's sidebar have. A phone switches in a sheet and is not sent it. */
export const loadStoreMenu = async () => (await import('./store-menu-panel.tsx')).StoreMenuPanel
