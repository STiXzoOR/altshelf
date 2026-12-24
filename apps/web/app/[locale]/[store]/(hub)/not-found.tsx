import { NotFoundPage } from '@/modules/hub/not-found-page'

/** Under the hub's layout, so that the sidebar beside it has its categories. `[...rest]` sends every unknown address here. */
export default function NotFound() {
  return <NotFoundPage />
}
