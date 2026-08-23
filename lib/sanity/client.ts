import 'server-only'

import {createClient} from 'next-sanity'

import {apiVersion, dataset, projectId} from './env'

// Server-only: the read token never reaches the browser. Create it in
// sanity.io/manage → API → Tokens (Reader) and set SANITY_API_READ_TOKEN.
const readToken = assertValue(
  process.env.SANITY_API_READ_TOKEN,
  'Missing environment variable: SANITY_API_READ_TOKEN (create a Reader token in sanity.io/manage)',
)

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  perspective: 'published',
  token: readToken,
})

function assertValue<T>(v: T | undefined, errorMessage: string): T {
  if (v === undefined) {
    throw new Error(errorMessage)
  }

  return v
}
