import { authorPersonJsonLd, authorProfilePath } from './author.ts'
import { absoluteUrl } from './site-url.ts'

export function profilePageJsonLd(): Record<string, unknown> {
  const url = absoluteUrl(authorProfilePath)
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${url}#profile`,
    url,
    name: 'O mnie · Sebastian Zakrzewski',
    mainEntity: authorPersonJsonLd(),
  }
}
