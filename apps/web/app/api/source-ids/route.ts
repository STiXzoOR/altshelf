/**
 * Every source's page by the identity of its feed's address, for `/share`.
 *
 * All of them, so that the browser looks a shared address up itself and never has to say which it is. The site's own, and
 * no part of the published API.
 */
import { hub } from '@/data/hub'
import { apiJson } from '@/lib/api/respond'

export async function GET(): Promise<Response> {
  return apiJson({ sources: await hub().sourceIds() })
}
