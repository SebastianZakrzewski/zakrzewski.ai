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
import { ArticleTelemetry } from '@/features/telemetry/ArticleTelemetry.tsx'
import { readReleaseId } from '@/features/telemetry/release-id.ts'
import { articleJsonLd } from '@/features/seo/article-json-ld.ts'
import { JsonLd } from '@/features/seo/json-ld.tsx'
import { absoluteOpenGraphImage, twitterCardFromOpenGraph } from '@/features/seo/share-metadata.ts'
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
  const openGraph: NonNullable<Metadata['openGraph']> = {
    title: entry.post.title,
    description: entry.post.lead,
    type: 'article',
    url: postHref(slug),
    publishedTime: `${entry.post.publishedAt}T08:00:00.000Z`,
    modifiedTime: entry.post.updatedAt
      ? `${entry.post.updatedAt}T08:00:00.000Z`
      : `${entry.post.publishedAt}T08:00:00.000Z`,
    images: [
      {
        url: absoluteOpenGraphImage(publicCoverUrl(slug, entry.post.cover.file)),
        alt: entry.post.cover.alt,
      },
    ],
  }
  return {
    title: entry.post.title,
    description: entry.post.lead,
    alternates: { canonical: postHref(slug) },
    openGraph,
    twitter: twitterCardFromOpenGraph(openGraph),
  }
}

export default async function PublicArticlePage({ params }: PageProps) {
  const { slug } = await params
  const entry = requirePublicPost(slug)
  const minutes = publicReadingMinutes(slug)
  const readAlso = listRelatedPostCards(slug)
  const releaseId = readReleaseId()
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <ArticleTelemetry slug={slug} readAlsoCount={readAlso.length} releaseId={releaseId} />
      <JsonLd data={articleJsonLd(slug, entry.post)} />
      <ArticleReading
        slug={slug}
        post={entry.post}
        minutes={minutes}
        toc={getTableOfContents(slug)}
        readAlso={readAlso}
        Content={entry.Component}
      />
    </main>
  )
}
