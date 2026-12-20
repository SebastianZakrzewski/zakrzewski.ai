import type { Metadata } from 'next'
import { publicCoverUrl } from '@/features/content/public-cover-url.ts'
import { postHref } from '@/features/content/post-href.ts'
import {
  listPublicPostSlugs,
  publicReadingMinutes,
  requirePublicPost,
} from '@/features/content/public-posts.server.ts'
import styles from '../../page-shell.module.css'

type PageProps = {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams(): Array<{ slug: string }> {
  return listPublicPostSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const entry = requirePublicPost(slug)
  return {
    title: `${entry.post.title} · zakrzewski.ai`,
    description: entry.post.lead,
    alternates: { canonical: postHref(slug) },
    openGraph: {
      title: entry.post.title,
      description: entry.post.lead,
      type: 'article',
      url: postHref(slug),
      images: [
        {
          url: publicCoverUrl(slug, entry.post.cover.file),
          alt: entry.post.cover.alt,
        },
      ],
    },
  }
}

export default async function PublicArticlePage({ params }: PageProps) {
  const { slug } = await params
  const entry = requirePublicPost(slug)
  const minutes = publicReadingMinutes(slug)
  const Content = entry.Component
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <article data-slug={slug} data-href={postHref(slug)}>
        <p data-testid="article-reading-minutes" data-minutes={String(minutes)}>
          {minutes} min czytania
        </p>
        <h1>{entry.post.title}</h1>
        <p>{entry.post.lead}</p>
        <Content />
      </article>
    </main>
  )
}
