import { AUTHOR_ID } from '../content/post-schema.ts'
import { absoluteUrl } from './site-url.ts'

export const AUTHOR_DISPLAY_NAME = 'Sebastian Zakrzewski'

export const authorProfilePath = '/o-mnie' as const

export function authorPersonJsonLd(): Record<string, unknown> {
  return {
    '@type': 'Person',
    '@id': `${absoluteUrl(authorProfilePath)}#person`,
    name: AUTHOR_DISPLAY_NAME,
    identifier: AUTHOR_ID,
    url: absoluteUrl(authorProfilePath),
    image: absoluteUrl('/images/sebastian-portrait.webp'),
  }
}
