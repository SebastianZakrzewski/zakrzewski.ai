import type { Metadata } from 'next'
import { absoluteUrl } from './site-url.ts'

export function twitterCardFromOpenGraph(
  openGraph: NonNullable<Metadata['openGraph']>,
): NonNullable<Metadata['twitter']> {
  const images = openGraph.images
  const firstImage = Array.isArray(images) ? images[0] : images
  const imageUrl =
    firstImage && typeof firstImage === 'object' && 'url' in firstImage
      ? String(firstImage.url)
      : undefined

  return {
    card: imageUrl ? 'summary_large_image' : 'summary',
    title: typeof openGraph.title === 'string' ? openGraph.title : undefined,
    description: typeof openGraph.description === 'string' ? openGraph.description : undefined,
    images: imageUrl ? [imageUrl] : undefined,
  }
}

export function absoluteOpenGraphImage(path: string): string {
  return absoluteUrl(path)
}
