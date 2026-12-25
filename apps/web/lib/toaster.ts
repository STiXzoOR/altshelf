export type ToastEngine = typeof import('@altshelf/ui/components/toast')

let arrive: (engine: ToastEngine) => void = () => undefined

/** Settles once the toasts have loaded, whoever asked for them. `Toaster` waits for it to mount their region. */
export const toastEngine = new Promise<ToastEngine>((resolve) => {
  arrive = resolve
})

/**
 * The toasts, which no page has in its first load: UI SDK's are its largest single part, and a page is read without them.
 * `Toaster` asks for them when the page is idle, and a press that needs one before that asks here itself:
 *
 *     const { toast } = await loadToast()
 *     const id = toast(title, options)
 *     toast.dismiss(id)
 */
export async function loadToast(): Promise<ToastEngine> {
  const engine = await import('@altshelf/ui/components/toast')
  arrive(engine)

  return engine
}
