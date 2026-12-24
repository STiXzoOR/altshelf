import { appSchema, carrierSchema, listingSchema, sourceDetailSchema, sourceSchema } from '@/lib/api/schemas'
import { searchQuerySchema, searchResponseSchema } from '@/lib/api/search-schema'

/**
 * What the public API answers, read off the schemas rather than written out.
 *
 * §7.8 publishes the endpoints here, and the one way for documentation to be wrong is for it to be maintained
 * separately from the thing it documents. These field lists come from the same zod objects the handlers validate
 * their payloads against, so a field that stops being returned stops being documented in the same commit.
 */
interface Endpoint {
  path: string
  description: string
  fields: readonly string[]
}

const fieldsOf = (shape: Record<string, unknown>): readonly string[] => Object.keys(shape).toSorted()

/** An app's fields, and those of each source that carries it: what a client installs with is in there. */
const APP_FIELDS = [
  ...fieldsOf(appSchema.shape),
  ...fieldsOf(carrierSchema.shape).map((field) => `carriers[].${field}`)
]

export interface ApiReferenceProps {
  /** One sentence per endpoint, in the reader's language. */
  descriptions: Readonly<Record<'sources' | 'source' | 'app' | 'search', string>>
  /** What the field list is called. */
  fieldsLabel: string
}

export function ApiReference(props: ApiReferenceProps) {
  const endpoints: readonly Endpoint[] = [
    { path: '/api/v1/sources', description: props.descriptions.sources, fields: fieldsOf(sourceSchema.shape) },
    {
      path: '/api/v1/sources/{slug}',
      description: props.descriptions.source,
      fields: fieldsOf(sourceDetailSchema.shape)
    },
    { path: '/api/v1/apps/{bundleId}', description: props.descriptions.app, fields: APP_FIELDS },
    {
      path: '/api/v1/search',
      description: props.descriptions.search,
      // What stands around the results, one result's own, and the query's keys, because what a caller can ask is the half
      // of a search endpoint that is not obvious.
      fields: [
        ...fieldsOf(searchResponseSchema.shape),
        ...fieldsOf(listingSchema.shape),
        ...fieldsOf(searchQuerySchema.shape).map((key) => `?${key}`)
      ]
    }
  ]

  return (
    <dl data-slot='api-reference' className='flex flex-col gap-5'>
      {endpoints.map((endpoint) => (
        <div key={endpoint.path} className='flex flex-col gap-1'>
          <dt className='font-mono text-sm font-semibold'>{endpoint.path}</dt>
          <dd className='flex flex-col gap-1 text-muted-foreground'>
            <span>{endpoint.description}</span>
            <span className='text-sm'>
              {props.fieldsLabel}: <span className='font-mono'>{endpoint.fields.join(', ')}</span>
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
