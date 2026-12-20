import type { Metadata } from 'next'
import { ArticleReading } from '@/features/articles/ArticleReading.tsx'
import { publicCoverUrl } from '@/features/content/public-cover-url.ts'
import { postHref } from '@/features/content/post-href.ts'
import {
  getTableOfContents,
  listRelatedPostCards,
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
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <ArticleReading
        slug={slug}
        post={entry.post}
        minutes={minutes}
        toc={getTableOfContents(slug)}
        readAlso={listRelatedPostCards(slug)}
        Content={entry.Component}
      />
    </main>
  )
}
